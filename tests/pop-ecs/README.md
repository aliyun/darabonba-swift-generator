# Swift ECS User-Agent regression

Run `npm test` at the generator root. The fixture uses the POP DescribeRegions
DSL with one regional endpoint and the declarations required to parse it.
It intentionally references Core 1.0.7 to check that the generated client
and the four dependency files are upgraded together.

Use Swift OpenAPI Core 1.2.0 or later. Before publication, use an isolated
SwiftPM mirror of darabonba-openapi containing the candidate tag. Publish
Core before distributing products generated with this version.

```sh
cd tests/pop-ecs/swift-probe
swift build
node ../header.js .build/debug/Probe
ECS_TEST_MODE=local node ../header.js .build/debug/Probe
ECS_TEST_MODE=disabled node ../header.js .build/debug/Probe
```

The receiver checks one request per invocation and the client verifies the
decoded request ID. The provided endpoint should report ep=p. The local case
checks the endpoint computed from the regional mapping, then routes the
request to loopback and expects ep=l. Both send acua/1.0.0 with pv=u before packaging
and preserve the caller UA. Disabling insights removes both SDK segments.

For the Core-only upgrade check, replace the generated product with the
previous fixture output and rebuild against the same new Core. Run the probe
with ECS_TEST_MODE=legacy to check that the old product keeps acua/0.5.0
without ep or pv. All cases use dummy credentials.

## Post-generation version regression

Run on macOS with SwiftPM and Core 1.2.0. Before release, configure local mirrors in swift-probe/.swiftpm/configuration.

After generation, run `python3 tests/pop-ecs/release.py` at the repository root. The test stages the product in a temporary directory, changes the package version twice and checks the exact pv on loopback HTTP requests without regenerating the client.
