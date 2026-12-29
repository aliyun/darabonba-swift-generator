Pod::Spec.new do |spec|

  spec.name         = "AlibabacloudExample"
  spec.version      = "1.2.3"
  spec.license      = "Apache 2.0"
  spec.summary      = "alibabacloud AlibabacloudExample SDK for Swift"
  spec.homepage     = "https://github.com/alibabacloud/AlibabacloudExample.git" 
  spec.author       = { "Alibabacloud" => "" }

  spec.source       = { :git => spec.homepage + '.git', :tag => spec.version }
  spec.source_files = 'Sources/**/*.swift'
  spec.resource_bundles = { 'Alibabacloud_Example_Alibabacloud_Example' => ['Sources/Alibabacloud_Example/sdk-version.txt'] }

  spec.ios.framework   = 'Foundation'

  spec.ios.deployment_target     = '13.0'
  spec.osx.deployment_target     = '10.15'
  spec.watchos.deployment_target = '6.0'
  spec.tvos.deployment_target    = '13.0'

  spec.dependency 'Tea',  '>= 1.0.3', '< 2.0.0'
  spec.dependency 'AlibabacloudOpenApi',  '~> 1.2.0'

  spec.swift_version='5.6'
end
