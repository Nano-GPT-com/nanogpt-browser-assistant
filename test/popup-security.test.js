const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const browserName of ['Chrome', 'Firefox']) {
  test(`${browserName} popup renders blocked-site input as text and preserves removal`, async () => {
    const hostile = '<img src=x onerror="alert(1)">';
    let domains = ['example.com', hostile];
    const htmlWrites = [];
    class Element {
      constructor() { this.children = []; this.listeners = {}; this.dataset = {}; this.textContent = ''; }
      set innerHTML(value) {
        htmlWrites.push(value);
        this.children = [];
        this.parts = { span: new Element(), button: new Element() };
      }
      querySelector(name) { return this.parts[name]; }
      addEventListener(name, fn) { this.listeners[name] = fn; }
      appendChild(child) { this.children.push(child); }
    }
    const elements = new Map();
    const getElement = id => {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    };
    const respond = (value, callback) => callback ? callback(value) : Promise.resolve(value);
    const api = {
      storage: { local: {
        get(key, callback) { return respond(key === 'blacklistedDomains' ? { blacklistedDomains: domains } : {}, callback); },
        set(value, callback) { if (value.blacklistedDomains) domains = value.blacklistedDomains; return respond(undefined, callback); },
      } },
      commands: { getAll(callback) { return respond([], callback); } },
    };
    const context = {
      document: {
        getElementById: getElement,
        createElement: () => new Element(),
        addEventListener: (_name, callback) => callback(),
      },
      chrome: api, browser: api, prompt: () => hostile,
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', `${browserName} extension`, 'popup.js'), 'utf8'), context);
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await flush();
    const list = getElement('blacklist-items');
    assert.equal(list.children.length, 2);
    assert.equal(list.children[0].querySelector('span').textContent, 'example.com');
    assert.equal(list.children[1].querySelector('span').textContent, hostile);
    assert.ok(htmlWrites.every(value => !value.includes(hostile)), 'user input must never reach an HTML sink');
    list.children[1].querySelector('button').listeners.click();
    await flush();
    assert.deepEqual(Array.from(domains), ['example.com']);
    assert.equal(list.children.length, 1);
    getElement('add-site').listeners.click();
    await flush();
    assert.deepEqual(Array.from(domains), ['example.com', hostile]);
    assert.equal(list.children[1].querySelector('span').textContent, hostile);
    assert.ok(htmlWrites.every(value => !value.includes(hostile)));
  });
}
