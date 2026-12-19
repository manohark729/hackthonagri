import torch
import timm

model = timm.create_model("nfnet_f1", pretrained=False, num_classes=88)
model.eval()

dummy = torch.randn(1, 3, 512, 512)

print("Starting ONNX export...")

torch.onnx.export(
    model,
    dummy,
    "nfnet_test.onnx",
    input_names=["image"],
    output_names=["output"],
    opset_version=18,
)

print("ONNX export successful")
