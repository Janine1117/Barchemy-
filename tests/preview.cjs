// Component behavior checks; these do not replace browser/mobile walkthroughs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { create, act } = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
let pathname = '/memory';
const saved = new Map();
let blocked = false;
const storage = { getItem(key) { if (blocked) throw Error('storage blocked'); return saved.get(key) ?? null; }, setItem(key, value) { if (blocked) throw Error('storage blocked'); saved.set(key, value); } };
function load(path) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, globalThis: { localStorage: storage }, require(name) {
    if (name === 'react-native') return { View: 'View', Text: 'Text', ScrollView: 'ScrollView', Pressable: 'Pressable', TextInput: 'TextInput', StyleSheet: { create: x => x } };
    if (name === 'expo-router') return { Link: 'Link', Stack: 'Stack', usePathname: () => pathname };
    if (name === '../Lib/jbink') return load('Lib/jbink.ts');
    return require(name);
  } }, { filename: path });
  return module.exports;
}
(async () => {
  const Layout = load('app/_layout.tsx').default;
  let tree;
  await act(async () => { tree = create(React.createElement(Layout)); });
  assert.equal(tree.root.findAllByType('Pressable').length, 1, 'direct memory link requires confirmation');
  assert.equal(tree.root.findByType('Stack').parent.props.style.display, 'none');
  pathname = '/privacy';
  await act(async () => tree.update(React.createElement(Layout)));
  assert.equal(tree.root.findAllByType('Pressable').length, 0, 'policies available before confirming');
  pathname = '/ask';
  await act(async () => tree.update(React.createElement(Layout)));
  await act(async () => tree.root.findByType('Pressable').props.onPress());
  assert.equal(saved.get('barchemy.age-confirmed.v1'), 'yes');
  await act(async () => tree.unmount());
  await act(async () => { tree = create(React.createElement(Layout)); });
  assert.equal(tree.root.findAllByType('Pressable').length, 0, 'confirmation survives remount');
  await act(async () => tree.unmount());
  saved.clear(); blocked = true;
  await act(async () => { tree = create(React.createElement(Layout)); });
  await act(async () => tree.root.findByType('Pressable').props.onPress());
  assert.equal(tree.root.findAllByType('Pressable').length, 0, 'session confirmation works when storage blocked');
  await act(async () => tree.unmount());
  blocked = false;
  const Ask = load('app/ask.tsx').default;
  await act(async () => { tree = create(React.createElement(Ask)); });
  const sendButton = () => tree.root.findAllByType('Pressable').find(button => button.props.children?.props?.children === 'SEND MESSAGE →');
  const questionButton = tree.root.findAllByType('Pressable').find(button => button.props.children?.props?.children === 'Can you recommend something fruity?');
  await act(async () => questionButton.props.onPress());
  assert.equal(tree.root.findByType('TextInput').props.value, 'Can you recommend something fruity?');
  assert.equal(saved.get('barchemy.preview.responses.v1'), undefined, 'selecting a question does not spend a response');
  for (let i = 0; i < 10; i++) {
    await act(async () => tree.root.findByType('TextInput').props.onChangeText('Something fruity'));
    await act(async () => sendButton().props.onPress());
    assert.equal(saved.get('barchemy.preview.responses.v1'), String(i + 1));
  }
  assert.equal(tree.root.findAllByType('TextInput').length, 0, 'ten responses remove message input');
  await act(async () => tree.unmount());
  await act(async () => { tree = create(React.createElement(Ask)); });
  assert.equal(tree.root.findAllByType('TextInput').length, 0, 'response limit survives remount');
  await act(async () => tree.unmount());
  console.log('Preview component checks passed: direct-route age confirmation, policies, persistence, blocked storage, ten-response limit.');
})().catch(error => { console.error(error); process.exitCode = 1; });
