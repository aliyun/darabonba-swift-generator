'use strict';

const path = require('path');
const fs = require('fs');
const assert = require('assert');
require('mocha-sinon');

const DSL = require('@darabonba/parser');
const Generator = require('../src/generator');

const lang = 'swift';

const expectedDir = path.join(__dirname, 'expected/');
const fixturesDir = path.join(__dirname, 'fixtures/');
const outputDir = path.join(__dirname, '../', 'output/tests/');

function generate(moduleName, options = {}) {
  const mainFilePath = path.join(fixturesDir, moduleName, 'main.dara');
  const moduleOutputDir = path.join(outputDir, moduleName);
  const prefixDir = path.join(fixturesDir, moduleName);
  const pkgContent = fs.readFileSync(
    fs.existsSync(path.join(prefixDir, 'Darafile')) ? path.join(prefixDir, 'Darafile') : path.join(prefixDir, 'Teafile'), 'utf8');
  const pkgInfo = JSON.parse(pkgContent);
  const config = {
    outputDir: moduleOutputDir,
    pkgDir: path.join(fixturesDir, moduleName),
    ...pkgInfo,
    ...options
  };
  const generator = new Generator(config, lang);

  const dsl = fs.readFileSync(mainFilePath, 'utf8');
  const ast = DSL.parse(dsl, mainFilePath);
  generator.visit(ast);
  return config.outputDir;
}

function createIsolatedOutputDir(prefix) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  return fs.mkdtempSync(path.join(outputDir, prefix));
}

function check(moduleName, expectedFiles = []) {
  const moduleOutputDir = generate(moduleName);
  expectedFiles.forEach(element => {
    const outputFilePath = path.join(moduleOutputDir, element);
    const expectedFilePath = path.join(expectedDir, moduleName, element);
    const expected = fs.readFileSync(expectedFilePath, 'utf8');
    assert.deepStrictEqual(fs.readFileSync(outputFilePath, 'utf8'), expected);
  });
}

describe('Swift Generator', function () {
  it('add annotation should ok', function () {
    check('annotation', [
      'Sources/Darabonba_Main/Client.swift',
      'Sources/Darabonba_Main/Models.swift'
    ]);
  });

  it('api should ok', function () {
    check('api', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  // it('add comments should ok', function () {
  //   check('comment', [
  //     'Sources/Darabonba_Main/Client.swift',
  //     'Sources/Darabonba_Main/Models.swift'
  //   ]);
  // });

  it('complex should ok', function () {
    check('complex', [
      'Sources/Darabonba_Main/Client.swift',
      'Sources/Darabonba_Main/Models.swift'
    ]);
  });

  it('const should ok', function () {
    check('const', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('empty should ok', function () {
    check('empty', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('function should ok', function () {
    check('function', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('import should ok', function () {
    check('import', [
      'Sources/Package/Client.swift',
      'Package.swift',
      'Package.podspec',
      'Cartfile',
      '.gitignore',
      '.swiftformat'
    ]);
  });

  it('map should ok', function () {
    check('map', [
      'Sources/Darabonba_Main/Client.swift',
      'Sources/Darabonba_Main/Models.swift'
    ]);
  });

  it('model should ok', function () {
    check('model', [
      'Sources/Darabonba_Main/Client.swift',
      'Sources/Darabonba_Main/Models.swift'
    ]);
  });

  it('statements should ok', function () {
    check('statements', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('super should ok', function () {
    check('super', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('alias should ok', function () {
    check('alias', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('number should ok', function () {
    check('number', [
      'Sources/Darabonba_Main/Client.swift',
    ]);
  });

  it('package should ok', function () {
    check('package', [
      'Sources/Package/Main.swift',
      'Package.swift',
      'Package.podspec',
      'Cartfile',
      '.gitignore',
      '.swiftformat'
    ]);
  });

  it('exec should ok', function () {
    check('exec', [
      'Client.swift',
    ]);
  });

  it('optional should ok', function () {
    check('optional', [
      'Sources/Darabonba_Main/Client.swift',
      'Sources/Darabonba_Main/Models.swift'
    ]);
  });

  it('CocoaPods names should match real producers and consumers for default and explicit naming', function () {
    const pairs = [
      {
        fixture: 'podspec/libraries/Library',
        name: 'VendorLibrary',
        version: '2.3.4'
      },
      {
        fixture: 'podspec/libraries/Named',
        name: 'CustomLibrary',
        version: '3.4.5'
      }
    ];
    const producers = pairs.map(pair => {
      const moduleOutputDir = generate(pair.fixture, {
        outputDir: createIsolatedOutputDir('podspec-producer-')
      });
      const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
      assert.ok(podspecName, `${pair.fixture} should generate a podspec`);
      assert.strictEqual(podspecName, `${pair.name}.podspec`);
      const podspec = fs.readFileSync(path.join(moduleOutputDir, podspecName), 'utf8');
      return {
        name: podspec.match(/spec\.name\s+= "([^"]+)"/)[1],
        version: podspec.match(/spec\.version\s+= "([^"]+)"/)[1],
        sourceTag: podspec.includes(':tag => spec.version')
      };
    });
    assert.deepStrictEqual(producers, pairs.map(pair => ({
      name: pair.name,
      version: pair.version,
      sourceTag: true
    })));

    const consumerOutputDir = generate('podspec', {
      outputDir: createIsolatedOutputDir('podspec-consumer-')
    });
    const consumerPodspecName = fs.readdirSync(consumerOutputDir).find(name => name.endsWith('.podspec'));
    assert.strictEqual(consumerPodspecName, 'VendorConsumer.podspec');
    const consumerPodspec = fs.readFileSync(path.join(consumerOutputDir, consumerPodspecName), 'utf8');
    const consumerPodfile = fs.readFileSync(path.join(consumerOutputDir, 'Podfile'), 'utf8');
    const consumerClient = fs.readFileSync(path.join(consumerOutputDir, 'Sources/Vendor_Consumer/Client.swift'), 'utf8');
    assert.ok(consumerPodspec.includes('spec.name         = "VendorConsumer"'));
    assert.ok(consumerPodspec.includes('spec.version      = "4.5.6"'));
    assert.ok(consumerPodspec.includes('spec.dependency \'Tea\',  \'>= 1.0.3\', \'< 2.0.0\''));
    pairs.forEach(pair => {
      assert.ok(consumerPodspec.includes(`spec.dependency '${pair.name}',  '~> ${pair.version}'`));
      assert.ok(consumerPodfile.includes(`pod '${pair.name}',  '~> ${pair.version}'`));
      assert.ok(consumerClient.includes(`import ${pair.name}`));
    });
  });

  it('OpenAPI products should register their package release and require a supporting Core', function () {
    const moduleOutputDir = generate('phase2', {
      releases: { swift: 'alibabacloud-sdk-swift/example:1.2.3' }
    });
    const generated = fs.readFileSync(path.join(moduleOutputDir, 'Sources/Alibabacloud_Example/Client.swift'), 'utf8');
    assert.strictEqual(generated, fs.readFileSync(path.join(expectedDir, 'phase2/Sources/Alibabacloud_Example/Client.swift'), 'utf8'));
    assert.ok(generated.includes('import AlibabacloudOpenApi'));
    assert.ok(generated.includes('try super.init(config)'));
    assert.ok(!generated.includes('@_spi'));
    assert.ok(generated.includes('AlibabacloudOpenApi.Client.registerProduct(self, version: DarabonbaProductMetadata.version)'));
    const packageManifest = fs.readFileSync(path.join(moduleOutputDir, 'Package.swift'), 'utf8');
    assert.strictEqual(packageManifest, fs.readFileSync(path.join(expectedDir, 'phase2/Package.swift'), 'utf8'));
    assert.ok(packageManifest.includes('name: "Alibabacloud_Example"'));
    assert.ok(packageManifest.includes('resources: [.copy("sdk-version.txt")]'));
    assert.strictEqual(fs.readFileSync(path.join(moduleOutputDir, 'Sources/Alibabacloud_Example/sdk-version.txt'), 'utf8'), 'u\n');
    assert.ok(packageManifest.includes('targets: ["Alibabacloud_Example"]'));
    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Sources/Alibabacloud_Example/Client.swift')));
    assert.ok(packageManifest.includes('.package(url: "https://github.com/alibabacloud-sdk-swift/darabonba-openapi", from: "1.2.0")'));
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    assert.strictEqual(podspecName, 'AlibabacloudExample.podspec');
    const podspec = fs.readFileSync(path.join(moduleOutputDir, podspecName), 'utf8');
    assert.strictEqual(podspec, fs.readFileSync(path.join(expectedDir, 'phase2/AlibabacloudExample.podspec'), 'utf8'));
    assert.ok(podspec.includes('spec.version      = "1.2.3"'));
    assert.ok(podspec.includes(':tag => spec.version'));
    assert.ok(!podspec.includes('spec.version      = "u"'));
    assert.ok(podspec.includes('spec.dependency \'Tea\',  \'>= 1.0.3\', \'< 2.0.0\''));
    assert.ok(!podspec.includes('spec.dependency \'Tea\',  \'~> 1.0.3\''));
  });

  it('uses the OpenAPI parent alias and preserves higher Core versions', function () {
    const pkgDir = path.join(fixturesDir, 'phase2');
    const original = JSON.parse(fs.readFileSync(path.join(pkgDir, 'libraries/OpenApi/Darafile'), 'utf8'));
    for (const [declared, required] of [['1.2.0-beta.1', '1.2.0'], ['1.2.0', '1.2.0'],
      ['1.2.1', '1.2.1'], ['1.10.0', '1.10.0'], ['2.0.0', '2.0.0']]) {
      const dir = createIsolatedOutputDir('swift-product-');
      const input = path.join(dir, 'main.dara');
      const config = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
      config.libraries = { Base: './core' };
      config.releases.swift = 'alibabacloud-sdk-swift/example:2.3.4';
      const source = 'import Base;\nextends Base;\ninit(options: Base.Config) { super(options); }';
      fs.mkdirSync(path.join(dir, 'core'));
      fs.writeFileSync(input, source);
      fs.writeFileSync(path.join(dir, 'Darafile'), JSON.stringify(config));
      fs.writeFileSync(path.join(dir, '.libraries.json'), '{}');
      original.releases.swift = 'alibabacloud-sdk-swift/darabonba-openapi:' + declared;
      fs.writeFileSync(path.join(dir, 'core/Darafile'), JSON.stringify(original));
      fs.copyFileSync(path.join(pkgDir, 'libraries/OpenApi/openapi.dara'), path.join(dir, 'core/openapi.dara'));
      const output = path.join(dir, 'out');
      new Generator({ ...config, pkgDir: dir, outputDir: output }, lang).visit(DSL.parse(source, input));
      const read = name => fs.readFileSync(path.join(output, name), 'utf8');
      assert.ok(read('Sources/Alibabacloud_Example/Client.swift').includes('registerProduct(self, version: DarabonbaProductMetadata.version)'));
      assert.ok(read('Package.swift').includes(`darabonba-openapi", from: "${required}"`));
      assert.ok(read('Cartfile').includes('darabonba-openapi ~> ' + required));
      assert.ok(read('AlibabacloudExample.podspec').includes(`'AlibabacloudOpenApi',  '~> ${required}'`));
    }
  });

  it('does not register a client extending an unrelated dependency', function () {
    const dir = generate('super');
    const client = fs.readdirSync(path.join(dir, 'Sources'))[0];
    const source = fs.readFileSync(path.join(dir, 'Sources', client, 'Client.swift'), 'utf8');
    assert.ok(!source.includes('registerProduct'));
    assert.ok(!fs.readFileSync(path.join(dir, 'Cartfile'), 'utf8').includes('darabonba-openapi'));
  });

  it('OpenAPI packages should generate podspecs only for concrete versions', function () {
    const concreteCases = [
      ['alibabacloud-sdk-swift/example:4.5.6', '4.5.6'],
      ['alibabacloud-sdk-swift/example:5.12.1', '5.12.1'],
      ['alibabacloud-sdk-swift/example:0.5.0', '0.5.0'],
      ['alibabacloud-sdk-swift/example:0.1', '0.1'],
      ['alibabacloud-sdk-swift/example:1.2.3-beta.1', '1.2.3-beta.1'],
      [null, '1.2.3'],
    ];
    concreteCases.forEach(([release, expected]) => {
      const moduleOutputDir = generate('phase2', {
        releases: release === null ? {} : { swift: release }
      });
      const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
      const podspec = fs.readFileSync(path.join(moduleOutputDir, podspecName), 'utf8');
      assert.ok(podspec.includes(`spec.version      = "${expected}"`), release);
      assert.ok(podspec.includes(':tag => spec.version'), release);
      const client = fs.readFileSync(path.join(moduleOutputDir, 'Sources/Alibabacloud_Example/Client.swift'), 'utf8');
      assert.ok(client.includes('registerProduct(self, version: DarabonbaProductMetadata.version)'));
      assert.ok(!podspec.includes('spec.version      = "u"'), release);
    });

    const invalidReleases = [
      'alibabacloud-sdk-swift/example:~2.3.4',
      'alibabacloud-sdk-swift/example:^2.3.4',
      'alibabacloud-sdk-swift/example:1.0.0 || 2.0.0',
      'alibabacloud-sdk-swift/example:not a version',
      'alibabacloud-sdk-swift/example',
      'alibabacloud-sdk-swift/example:u',
      'alibabacloud-sdk-swift/example:latest',
      'alibabacloud-sdk-swift/example:v3.4.5',
    ];
    function checkSwiftPMGeneration(options, message) {
      const phase2OutputDir = fs.mkdtempSync(path.join(outputDir, 'phase2-'));
      const moduleOutputDir = generate('phase2', { ...options, outputDir: phase2OutputDir });
      const clientPath = path.join(moduleOutputDir, 'Sources/Alibabacloud_Example/Client.swift');
      assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')), message);
      assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Cartfile')), message);
      assert.ok(fs.existsSync(clientPath), message);
      const source = fs.readFileSync(clientPath, 'utf8');
      assert.ok(source.includes('try super.init(config)'), message);
      assert.ok(source.includes('registerProduct(self, version: DarabonbaProductMetadata.version)'), message);
      assert.ok(!fs.readdirSync(moduleOutputDir).some(name => name.endsWith('.podspec')), message);
    }

    invalidReleases.forEach(release => {
      checkSwiftPMGeneration({ releases: { swift: release } }, release);
    });
    checkSwiftPMGeneration({ version: null, releases: {} }, 'missing version');
  });

  it('OpenAPI regeneration should remove a generator-owned stale podspec', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-regeneration-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    assert.ok(fs.readFileSync(podspecPath, 'utf8').includes('spec.version      = "4.5.6"'));

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')));
    assert.ok(!fs.existsSync(podspecPath), 'stale generator-owned podspec should be removed');
  });

  it('OpenAPI regeneration should remove a CRLF generator-owned stale podspec', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-crlf-podspec-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const original = fs.readFileSync(podspecPath, 'utf8');
    fs.writeFileSync(podspecPath, original.replace(/\n/g, '\r\n'));

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')));
    assert.ok(!fs.existsSync(podspecPath), 'CRLF conversion must not make a stale generated podspec user-owned');
  });

  it('OpenAPI regeneration should remove a trailing-whitespace-only generated podspec', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-whitespace-podspec-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const original = fs.readFileSync(podspecPath, 'utf8');
    fs.writeFileSync(podspecPath, original.replace(/(spec\.summary[^\n]*)/, '$1 '));

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')));
    assert.ok(!fs.existsSync(podspecPath), 'trailing whitespace must not preserve stale generated metadata');
  });

  it('OpenAPI regeneration should preserve a manually edited podspec summary', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-edited-podspec-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const edited = fs.readFileSync(podspecPath, 'utf8').replace(
      /spec\.summary {6}= "[^"]*"/,
      'spec.summary      = "Manually curated summary"'
    );
    fs.writeFileSync(podspecPath, edited);

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')));
    assert.strictEqual(fs.readFileSync(podspecPath, 'utf8'), edited);
  });

  it('OpenAPI regeneration should preserve a manually edited version', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-edited-version-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const edited = fs.readFileSync(podspecPath, 'utf8').replace('spec.version      = "4.5.6"', 'spec.version      = "9.9.9"');
    fs.writeFileSync(podspecPath, edited);

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(podspecPath), 'a version-only user edit must be preserved');
    assert.strictEqual(fs.readFileSync(podspecPath, 'utf8'), edited);
  });

  it('OpenAPI regeneration should use the last generated snapshot across metadata changes', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-version-whitespace-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      packageInfo: { desc: 'First generated summary' },
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const original = fs.readFileSync(podspecPath, 'utf8');
    fs.writeFileSync(podspecPath, original.replace(/(spec\.version[^\n]*)/, '$1 '));

    generate('phase2', {
      outputDir: moduleOutputDir,
      packageInfo: { desc: 'Changed next-run summary' },
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(!fs.existsSync(podspecPath), 'normalized last-generated content should remain removable');
  });

  it('OpenAPI regeneration should preserve a user-owned podspec', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-user-podspec-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const userPodspec = `Pod::Spec.new do |spec|
  spec.name         = "UserOwned"
  spec.version      = "9.9.9"
  spec.source       = { :git => "https://example.com/user-owned.git", :tag => "v9.9.9" }
end
`;
    fs.writeFileSync(podspecPath, userPodspec);

    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    assert.ok(fs.existsSync(path.join(moduleOutputDir, 'Package.swift')));
    assert.strictEqual(fs.readFileSync(podspecPath, 'utf8'), userPodspec);
  });

  it('OpenAPI regeneration should preserve podspecs with missing or invalid snapshots', function () {
    const moduleOutputDir = createIsolatedOutputDir('phase2-invalid-snapshot-');
    generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:4.5.6' }
    });
    const podspecName = fs.readdirSync(moduleOutputDir).find(name => name.endsWith('.podspec'));
    const podspecPath = path.join(moduleOutputDir, podspecName);
    const snapshotPath = `${podspecPath}.darabonba.sha256`;
    const original = fs.readFileSync(podspecPath, 'utf8');
    const regenerate = () => generate('phase2', {
      outputDir: moduleOutputDir,
      releases: { swift: 'alibabacloud-sdk-swift/example:latest' }
    });

    fs.unlinkSync(snapshotPath);
    regenerate();
    assert.strictEqual(fs.readFileSync(podspecPath, 'utf8'), original);

    fs.writeFileSync(snapshotPath, 'not-a-sha256');
    regenerate();
    assert.strictEqual(fs.readFileSync(podspecPath, 'utf8'), original);
    assert.strictEqual(fs.readFileSync(snapshotPath, 'utf8'), 'not-a-sha256');
  });
});
