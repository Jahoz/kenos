/// The words the app tells its web shell (`web/index.html`).
///
/// The shell cannot read the accord: on the web the pact lives
/// encrypted in the secure store (`flutter_secure_storage_web`), which
/// the shell must not decipher. So the app speaks — two events on the
/// page, and nothing else crosses:
///
/// - [tellShellAccordWaiting]: the accord waits on the door. The
///   shell's install bar steps aside and holds — it never sits over
///   the pact's button.
/// - [tellShellTravellerEntered]: the traveller stands on the sky with
///   no accord waiting — signed just now, or long ago. The bar may
///   speak.
///
/// The event names are the contract with the shell's script; a test
/// pins that the shell listens to exactly these. Off the web (native,
/// tests) the words fall silent.
library;

export 'shell_word_stub.dart'
    if (dart.library.js_interop) 'shell_word_web.dart';

/// The accord waits on the door.
const String kShellWordAccordWaiting = 'kenos-accord-waiting';

/// The traveller entered.
const String kShellWordEntered = 'kenos-entered';
