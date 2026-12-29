'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const DSL = require('@darabonba/parser');
const Generator = require('../src/generator');

describe('POP ECS DescribeRegions', function () {
  it('registers the ECS release after endpoint resolution and upgrades the Core requirement', function () {
    const pkgDir = path.join(__dirname, 'fixtures/pop-ecs');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Teafile'), 'utf8'));
    const main = path.join(pkgDir, pkg.main);
    const ast = DSL.parse(fs.readFileSync(main, 'utf8'), main);
    const outputDir = path.join(__dirname, 'output/pop-ecs');
    const generator = new Generator({ pkgDir, outputDir, ...pkg }, 'swift');
    generator.visit(ast);

    const client = 'Sources/AlibabacloudEcs20140526/Client.swift';
    for (const file of [client, 'Sources/AlibabacloudEcs20140526/DarabonbaProductMetadata.swift',
      'Sources/AlibabacloudEcs20140526/sdk-version.txt', 'Package.swift', 'Cartfile', 'Podfile', 'AlibabacloudEcs20140526.podspec']) {
      const actual = fs.readFileSync(path.join(outputDir, file), 'utf8');
      const expected = fs.readFileSync(path.join(__dirname, 'expected/pop-ecs', file), 'utf8');
      assert.strictEqual(actual.replace(/[ \t]+$/gm, '').trimEnd(), expected.trimEnd(), file);
    }
    const source = fs.readFileSync(path.join(outputDir, client), 'utf8');
    const register = 'AlibabacloudOpenApi.Client.registerProduct(self, version: DarabonbaProductMetadata.version)';
    assert.strictEqual(source.split(register).length, 2);
    assert.ok(source.indexOf(register) > source.indexOf('self._endpoint = try getEndpoint('));
  });
});
