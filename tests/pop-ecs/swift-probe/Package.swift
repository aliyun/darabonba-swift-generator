// swift-tools-version:5.6
import PackageDescription

let package = Package(
    name: "EcsHeaderCheck",
    platforms: [.macOS(.v10_15)],
    dependencies: [
        .package(path: "../../output/pop-ecs"),
        .package(url: "https://github.com/alibabacloud-sdk-swift/darabonba-openapi", from: "1.2.0")
    ],
    targets: [
        .executableTarget(
            name: "Probe",
            dependencies: [
                .product(name: "AlibabacloudEcs20140526", package: "pop-ecs"),
                .product(name: "AlibabacloudOpenApi", package: "darabonba-openapi")
            ],
            path: ".",
            sources: ["Probe.swift"]
        )
    ]
)
