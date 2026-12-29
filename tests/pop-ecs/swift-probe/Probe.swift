import Foundation
import AlibabacloudOpenApi
import AlibabacloudEcs20140526

@main
struct Probe {
    static func main() async throws {
        guard let endpoint = ProcessInfo.processInfo.environment["ECS_TEST_ENDPOINT"] else {
            fatalError("run with header.js")
        }
        let config = AlibabacloudOpenApi.Config()
        let mode = ProcessInfo.processInfo.environment["ECS_TEST_MODE"]
        config.endpoint = mode == "local" ? nil : endpoint
        config.disableSdkUserAgentInsights = mode == "disabled"
        config.regionId = "cn-hangzhou"
        config.protocol_ = "HTTP"
        config.accessKeyId = "example"
        config.accessKeySecret = "example-secret"
        config.userAgent = "example/1.0"
        let client = try AlibabacloudEcs20140526.Client(config)
        if mode == "local" {
            precondition(client._endpoint == "ecs-cn-hangzhou.aliyuncs.com")
            // Send the locally resolved request to the test server only.
            client._endpoint = endpoint
        }
        let reply = try await client.describeRegions(DescribeRegionsRequest())
        precondition(reply.body?.requestId == "local-ecs-test")
    }
}
