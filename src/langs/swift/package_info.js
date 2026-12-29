'use strict';

// eslint-disable-next-line no-unused-vars
const debug = require('../../lib/debug');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const BasePackageInfo = require('../common/package_info');
const { _deepClone, _upperFirst, _camelCase, _name, _dir } = require('../../lib/helper');
const Emitter = require('../../lib/emitter');

function getReleaseVersion(meta) {
  let version = meta.version;
  if (meta.releases && meta.releases.swift) {
    let tmp = meta.releases.swift.split(':');
    version = tmp[1];
  }
  return version;
}

// Only generated OpenAPI subclasses call Client.registerProduct. Older DSL
// snapshots can still refer to 1.0.x. Do not lower a newer declared minimum.
function minimumVersion(version, minimum) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(version);
  if (match) {
    const parts = minimum.split('.').map(Number);
    for (let i = 0; i < parts.length; i++) {
      const value = Number(match[i + 1]);
      if (value !== parts[i]) {
        return value > parts[i] ? version : minimum;
      }
    }
  }
  return minimum;
}

function getPackageVersion(meta) {
  const release = meta.releases && meta.releases.swift;
  let version = meta.version;
  if (typeof release === 'string' && release.trim()) {
    const separator = release.lastIndexOf(':');
    version = separator >= 0 ? release.substring(separator + 1).trim() : '';
  }
  version = typeof version === 'string' ? version.trim() : '';
  // CocoaPods uses Gem::Version: a numeric dotted release with an optional
  // prerelease suffix. Ranges, tags such as latest/v1.2.3 and sentinels are not
  // confirmable CocoaPods releases and must not become spec.version/source tags.
  if (!/^[0-9]+(?:\.[0-9A-Za-z]+)*(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(version)) {
    return null;
  }
  return version;
}

function getPodName(packageName) {
  return _upperFirst(_camelCase(_name(packageName)));
}

function normalizePodspec(content) {
  return content.replace(/\r\n/g, '\n').split('\n')
    .map(line => line.replace(/[ \t]+$/, '')).join('\n');
}

function podspecDigest(content) {
  return crypto.createHash('sha256').update(normalizePodspec(content), 'utf8').digest('hex');
}

function podspecSnapshotPath(podspecPath) {
  return `${podspecPath}.darabonba.sha256`;
}

function isGeneratorOwnedPodspec(podspecPath) {
  const snapshotPath = podspecSnapshotPath(podspecPath);
  if (!fs.existsSync(snapshotPath)) {
    return false;
  }
  const snapshot = fs.readFileSync(snapshotPath, 'utf8').trim();
  if (!/^[0-9a-f]{64}$/.test(snapshot)) {
    return false;
  }
  return podspecDigest(fs.readFileSync(podspecPath, 'utf8')) === snapshot;
}

class PackageInfo extends BasePackageInfo {
  emit(objects) {
    this.packageInfo = this.config.packageInfo || {};
    this.name = this.config.name;
    this.scope = this.config.scope;
    const scope = _upperFirst(_camelCase(_name(this.scope)));
    const name = _upperFirst(_camelCase(_name(this.name)));
    this.package = this.packageInfo.name ?
      _upperFirst(_camelCase(_name(this.packageInfo.name)))
      : `${scope}_${name}`;
    const object = objects.find(obj => obj.type === 'client');
    this.client = object;
    this.imports = [];
    this.dependencies = _deepClone(this.dependencies);
    const parent = object && object.extends && object.extends.length === 1 && object.extends[0].replace(/^\^/, '');
    const dependency = parent && this.dependencies[parent];
    if (dependency && dependency.package_name === 'AlibabacloudOpenApi' && dependency.client_name === 'Client') {
      this.productCore = parent;
      // The publisher owns this resource. Do not bake a pre-release guess into Client.swift.
      const dir = path.join(this.config.dir, 'Sources', this.package);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'sdk-version.txt'), 'u\n');
      this.renderAuto(path.join(__dirname, 'files/ProductMetadata.swift.tmpl'),
        path.join(dir, 'DarabonbaProductMetadata.swift'), { name: this.package });
    }

    this.cartfile();
    this.packageManage();
    this.podspec();
    this.podfile();
    this.others();
    if (this.config.withTest) {
      this.tests();
    }
  }

  tests() {
    this.renderAuto(
      path.join(__dirname, './files/XCTestManifests.swift.tmpl'),
      path.join(this.config.dir, `Tests/${this.package}/XCTestManifests.swift`), {
        name: this.package
      }
    );
    this.renderAuto(
      path.join(__dirname, './files/TestCase.swift.tmpl'),
      path.join(this.config.dir, `Tests/${this.package}/${this.package}Tests.swift`), {
        name: this.package
      }
    );
    this.renderAuto(
      path.join(__dirname, './files/LinuxMain.swift.tmpl'),
      path.join(this.config.dir, 'Tests/LinuxMain.swift'), {
        name: this.package
      }
    );
  }

  others() {
    const files = [
      '.gitignore',
      '.swiftformat',
    ];
    files.forEach(file => {
      this.renderAuto(
        path.join(__dirname, `./files/${file}.tmpl`),
        path.join(this.config.dir, file)
      );
    });
  }

  dependencyVersion(key) {
    const version = getReleaseVersion(this.dependencies[key].meta);
    if (key === this.productCore) {
      return minimumVersion(version, '1.2.0');
    }
    // CocoaPods ~> 1.0.x excludes the TeaUtils 1.1.1 required by this Core.
    if (this.productCore && this.dependencies[key].package_name === 'TeaUtils') {
      return minimumVersion(version, '1.1.1');
    }
    return version;
  }

  cartfile() {
    let writepath = path.join(this.config.dir, 'Cartfile');
    let emitter = new Emitter(this.config);
    emitter.emitln(`github aliyun/tea-swift ~> ${this.productCore ? '1.1.0' : '1.0.3'}`);
    Object.keys(this.dependencies).forEach((key) => {
      const item = this.dependencies[key];
      const meta = item.meta;
      const version = this.dependencyVersion(key);
      if (meta.swift && meta.swift.packageInfo && meta.swift.packageInfo.github) {
        emitter.emitln(`github ${meta.swift.packageInfo.github
          .replace('https://github.com/', '')
          .replace('http://github.com/', '')
          .replace('.git', '')} ~> ${version}`);
      } else {
        emitter.emitln(`github ${item.scope}/${item.package_name} ~> ${version}`);
      }
    });
    _dir(writepath);
    fs.writeFileSync(writepath, emitter.output);
  }

  packageManage() {
    let emitter = new Emitter(this.config);
    emitter.emitln('dependencies: [', 2);
    emitter.emitln('// Dependencies declare other packages that this package depends on.', 3);
    emitter.emitln('.package(url: "https://github.com/aliyun/tea-swift.git", from: "1.0.3"),', 3);
    let items = [];
    items.push('.product(name: "Tea", package: "tea-swift")');
    Object.keys(this.dependencies).forEach((key) => {
      const item = this.dependencies[key];
      const meta = item.meta;
      const version = this.dependencyVersion(key);
      let addr;
      if (meta.swift && meta.swift.packageInfo && meta.swift.packageInfo.github) {
        emitter.emitln(`.package(url: "${meta.swift.packageInfo.github}", from: "${version}"),`, 3);
        addr = meta.swift.packageInfo.github
          .replace('https://github.com/', '')
          .replace('http://github.com/', '')
          .replace('.git', '')
          .split('/')[1];
      } else {
        emitter.emitln(`.package(url: "https://github.com/${item.scope}/${item.package_name}.git", from: "${version}"),`, 3);
        addr = item.package_name;
      }
      items.push(`.product(name: "${item.package_name}", package: "${addr}")`);
    });
    emitter.emit(']', 2);
    let depen = items.join(`,
                        `);
    if (this.config.withTest) {
      items.unshift(`"${this.package}"`);
      let depenTest = items.join(', ');
      this.renderAuto(
        path.join(__dirname, './files/Package-test.swift.tmpl'),
        path.join(this.config.dir, 'Package.swift'), {
          name: this.package,
          SwiftPackageDependencies: emitter.output,
          versionResource: this.productCore ? ', resources: [.copy("sdk-version.txt")]' : '',
          SwiftPackageDependenciesNamespace: depen,
          SwiftPackageTestDependenciesNamespace: depenTest
        }
      );
    } else {
      this.renderAuto(
        path.join(__dirname, './files/Package.swift.tmpl'),
        path.join(this.config.dir, 'Package.swift'), {
          name: this.package,
          SwiftPackageDependencies: emitter.output,
          versionResource: this.productCore ? ', resources: [.copy("sdk-version.txt")]' : '',
          SwiftPackageDependenciesNamespace: depen
        }
      );
    }
  }

  podspec() {
    const version = getPackageVersion(this.config);
    const podName = getPodName(this.package);
    const podspecPath = path.join(this.config.dir, `${podName}.podspec`);
    const templatePath = path.join(__dirname, './files/podspec.tmpl');
    let author = `"${_upperFirst(this.scope)}" => ""`;
    if (this.packageInfo.author && this.packageInfo.email) {
      author = `"${this.packageInfo.author}" => "${this.packageInfo.email}"`;
    }

    let emitter = new Emitter(this.config);

    Object.keys(this.dependencies).forEach(key => {
      const item = this.dependencies[key];
      const version = this.dependencyVersion(key);
      let package_name = getPodName(item.package_name);
      emitter.emitln(`  spec.dependency '${package_name}',  '~> ${version}'`);
    });

    const params = {
      name: podName,
      productResources: this.productCore ?
        `\n  spec.resource_bundles = { '${this.package}_${this.package}' => ['Sources/${this.package}/sdk-version.txt'] }` : '',
      version: version || '',
      desc: this.packageInfo.desc || `${this.scope} ${podName} SDK for Swift`,
      homepage: this.packageInfo.github || `https://github.com/${this.scope}/${podName}.git`,
      author: author,
      podspecDependencies: emitter.output
    };
    if (version === null) {
      if (fs.existsSync(podspecPath) && isGeneratorOwnedPodspec(podspecPath)) {
        fs.unlinkSync(podspecPath);
        fs.unlinkSync(podspecSnapshotPath(podspecPath));
      }
      return;
    }

    this.renderAuto(templatePath, podspecPath, params);
    const snapshot = podspecDigest(fs.readFileSync(podspecPath, 'utf8'));
    fs.writeFileSync(podspecSnapshotPath(podspecPath), `${snapshot}\n`);
  }

  podfile() {
    let emitter = new Emitter(this.config);

    Object.keys(this.dependencies).forEach(key => {
      const item = this.dependencies[key];
      const version = this.dependencyVersion(key);
      let package_name = getPodName(item.package_name);
      emitter.emitln(`  pod '${package_name}',  '~> ${version}'`);
    });

    this.renderAuto(
      path.join(__dirname, './files/Podfile.tmpl'),
      path.join(this.config.dir, 'Podfile'), {
        name: this.package,
        podspecDependencies: emitter.output
      }
    );
  }
}

module.exports = PackageInfo;
