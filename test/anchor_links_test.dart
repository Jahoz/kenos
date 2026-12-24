import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// The dossier anchor (docs/ANCRAGE.md) is a liaison device, not a
/// mirror: it links the corpus, it must never duplicate it. That
/// promise is only worth its enforcement, so this test turns it into
/// a checked property of the repo — CI runs it on every PR through
/// `flutter test`, which no manual `make anchor-check` can guarantee.
///
/// It fails on:
///   - LINK ROT: a linked file no longer exists in the repo;
///   - GHOST SECTION: a `#fragment` matches no heading of its target
///     (GitHub-style slugs: lowercase, punctuation stripped, every
///     whitespace character becomes one dash).
/// Remote links (http/https/mailto) are out of scope: the repo cannot
/// vouch for what lives outside it.

const String kAnchorPath = 'docs/ANCRAGE.md';

/// A markdown link as written in the anchor: a target path (empty for
/// a same-document fragment) and an optional heading fragment.
class AnchorLink {
  const AnchorLink(this.target, this.fragment);

  final String target;
  final String? fragment;
}

bool _isRemote(String raw) =>
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('mailto:');

/// Markdown links of a document, remote targets excluded.
List<AnchorLink> extractLinks(String markdown) =>
    RegExp(r'\]\(([^)\s]+)\)')
        .allMatches(markdown)
        .map((match) => match.group(1)!)
        .where((raw) => !_isRemote(raw))
        .map((raw) {
      if (raw.startsWith('#')) {
        return AnchorLink('', raw.substring(1));
      }
      final hash = raw.indexOf('#');
      return hash == -1
          ? AnchorLink(raw, null)
          : AnchorLink(raw.substring(0, hash), raw.substring(hash + 1));
    }).toList();

/// GitHub-style heading slug: lowercase, emphasis/code markers and
/// punctuation/symbols stripped, every whitespace character becomes
/// one dash ("canon — ne" slugs to "canon--ne").
String slugify(String heading) => heading
    .replaceAll('`', '')
    .replaceAll('*', '')
    .toLowerCase()
    .replaceAllMapped(RegExp(r'[\p{P}\p{S}]', unicode: true), (_) => '')
    .replaceAllMapped(RegExp(r'\s'), (_) => '-');

/// Slugified ATX headings of a markdown document. Fenced code blocks
/// are skipped: a `# comment` inside a fence is not a heading.
Set<String> headingSlugs(String markdown) {
  final slugs = <String>{};
  var inFence = false;
  for (final line in markdown.split('\n')) {
    if (line.startsWith('```') || line.startsWith('~~~')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    final match = RegExp(r'^#{1,6}[ \t]+(.*)$').firstMatch(line);
    if (match == null) {
      continue;
    }
    final text =
        match.group(1)!.trim().replaceFirst(RegExp(r'[ \t]+#+[ \t]*$'), '');
    slugs.add(slugify(text));
  }
  return slugs;
}

/// Every violation found in an anchor document, one message per
/// broken thread. [baseDir] is the URI of the directory holding the
/// anchor; relative targets resolve against it.
List<String> anchorViolations(String markdown, Uri baseDir) {
  final violations = <String>[];
  final ownSlugs = headingSlugs(markdown);
  for (final link in extractLinks(markdown)) {
    if (link.target.isEmpty) {
      // Same-document fragment: resolve against the anchor itself.
      if (!ownSlugs.contains(link.fragment)) {
        violations.add('GHOST SECTION : #${link.fragment}');
      }
      continue;
    }
    final file = File.fromUri(baseDir.resolve(link.target));
    if (!file.existsSync()) {
      violations.add('LINK ROT     : ${link.target}');
      continue;
    }
    if (link.fragment != null &&
        !headingSlugs(file.readAsStringSync()).contains(link.fragment)) {
      violations.add(
          'GHOST SECTION : ${link.target}#${link.fragment}');
    }
  }
  return violations;
}

void main() {
  test('l’ancre ne tend aucun fil cassé vers le dépôt', () {
    final anchor = File(kAnchorPath);
    expect(
      anchor.existsSync(),
      isTrue,
      reason: '$kAnchorPath est absent : l’ancre du dossier a été déplacée '
          'ou supprimée — réviser ce test avec elle.',
    );
    final violations =
        anchorViolations(anchor.readAsStringSync(), anchor.parent.uri);
    expect(
      violations,
      isEmpty,
      reason: violations.join('\n'),
    );
  });

  test('le garde crie sur un fil cassé et se tait sur un fil sain', () {
    final dir = Directory.systemTemp.createTempSync('kenos_anchor_');
    addTearDown(() => dir.deleteSync(recursive: true));
    File('${dir.path}/cible.md')
        .writeAsStringSync('# Section Cible\n\nUn titre : ponctuation\n');
    final anchor = '[sain](cible.md), [section saine](cible.md#section-cible), '
        '[cassé](gone.md), [section fantôme](cible.md#section-fantome), '
        '[interne](#section-interne)\n';
    // "interne" carries no path: it targets a fragment of the anchor
    // document itself, which this fixture anchor does not carry — it
    // must be reported like any other ghost.
    final violations = anchorViolations(anchor, dir.uri);
    expect(violations, hasLength(3));
    expect(violations.join('\n'), contains('gone.md'));
    expect(violations.join('\n'), contains('cible.md#section-fantome'));
    expect(violations.join('\n'), contains('#section-interne'));
    // And the healthy threads alone keep it silent.
    final healthy = '[sain](cible.md), [section saine](cible.md#section-cible)'
        '\n# Section Interne\n[interne](#section-interne)\n';
    expect(anchorViolations(healthy, dir.uri), isEmpty);
  });

  test('la slugification suit GitHub, accents et tirets compris', () {
    expect(
      slugify('Lexique du ciel (canon — ne jamais confondre)'),
      'lexique-du-ciel-canon--ne-jamais-confondre',
    );
    expect(slugify('Stack'), 'stack');
    expect(slugify('Commands & `make`'), 'commands--make');
  });
}
