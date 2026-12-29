import Foundation
import Tea
import AlibabacloudOpenApi

open class Client : AlibabacloudOpenApi.Client {
    public override init(_ config: AlibabacloudOpenApi.Config) throws {
        try super.init(config)
        AlibabacloudOpenApi.Client.registerProduct(self, version: DarabonbaProductMetadata.version)
    }
}
