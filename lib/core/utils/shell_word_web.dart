import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'shell_word.dart';

/// The page's own event constructor (the shell listens on `window`).
@JS('CustomEvent')
external JSFunction get _customEvent;

void _tell(String word) {
  final event = _customEvent.callAsConstructor<JSObject>(word.toJS);
  globalContext.callMethod<JSAny?>('dispatchEvent'.toJS, event);
}

void tellShellAccordWaiting() => _tell(kShellWordAccordWaiting);

void tellShellTravellerEntered() => _tell(kShellWordEntered);
