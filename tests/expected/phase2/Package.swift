// swift-tools-version:5.6
// The swift-tools-version declares the minimum version of Swift required to build this package.
import PackageDescription

let package = Package(
        name: "Alibabacloud_Example",
        platforms: [.macOS(.v10_15),
                    .iOS(.v13),
                    .tvOS(.v13),
                    .watchOS(.v6)],
        products: [
            .library(
                    name: "Alibabacloud_Example",
                    targets: ["Alibabacloud_Example"])
        ],
        dependencies: [
            // Dependencies declare other packages that this package depends on.
            .package(url: "https://github.com/aliyun/tea-swift.git", from: "1.0.3"),
            .package(url: "https://github.com/alibabacloud-sdk-swift/darabonba-openapi", from: "1.2.0"),
        ],
        targets: [
            .target(
                    name: "Alibabacloud_Example",
                    dependencies: [
                        .product(name: "Tea", package: "tea-swift"),
                        .product(name: "AlibabacloudOpenApi", package: "darabonba-openapi")
                    ], resources: [.copy("sdk-version.txt")]),
        ],
        swiftLanguageVersions: [.v5]
)
