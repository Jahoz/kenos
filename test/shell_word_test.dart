import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:kenos/core/utils/shell_word.dart';

/// V3.94 — the contract between the app and its web shell. The install
/// bar (`web/index.html`) cannot read the pact, so the app speaks and
/// the shell listens: a renamed word on either side turns this red.
void main() {
  String shell() => File('web/index.html').readAsStringSync();

  test('the shell listens to the two words the app speaks', () {
    final html = shell();
    expect(html, contains("'$kShellWordAccordWaiting'"));
    expect(html, contains("'$kShellWordEntered'"));
  });

  test('the entry has its own key; the dismissal keeps its v2 key', () {
    final html = shell();
    expect(html, contains("localStorage.getItem('kenos.install.entered.v1')"));
    expect(html, contains("localStorage.getItem('kenos.install.dismissed.v2')"));
    expect(
      html,
      contains("localStorage.setItem('kenos.install.dismissed.v2', '1')"),
    );
  });

  test('off the web, the words fall silent', () {
    // The test VM has no page: the stub answers and nothing throws.
    tellShellAccordWaiting();
    tellShellTravellerEntered();
  });
}
