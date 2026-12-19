import os
import json
import base64
from io import BytesIO

import torch
import timm
from PIL import Image
from torchvision import transforms
from safetensors.torch import load_file
from huggingface_hub import hf_hub_download
from openai import OpenAI
from language_labels import OUTPUT_LABELS
from display_names import DISPLAY_NAMES


# ---------------------------------------------------------
# AgroMind model
# ---------------------------------------------------------

REPO = "Arko007/agromind-plant-disease-nfnet"

model_path = hf_hub_download(REPO, "model.safetensors")
config_path = hf_hub_download(REPO, "config.json")

with open(config_path, encoding="utf-8") as f:
    CONFIG = json.load(f)

MODEL = timm.create_model(
    CONFIG["architecture"],
    pretrained=False,
    num_classes=CONFIG["num_classes"],
)

MODEL.load_state_dict(load_file(model_path))
MODEL.eval()

TRANSFORM = transforms.Compose([
    transforms.Resize((512, 512)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.5, 0.5, 0.5],
        std=[0.5, 0.5, 0.5],
    ),
])


# ---------------------------------------------------------
# Language names
# ---------------------------------------------------------

LANGUAGE_NAMES = {
    "en": "English",
    "te": "Telugu",
    "hi": "Hindi",
}


# ---------------------------------------------------------
# AgroMind prediction
# ---------------------------------------------------------

def predict_crop_disease(image_bytes):
    image = Image.open(BytesIO(image_bytes)).convert("RGB")

    tensor = TRANSFORM(image).unsqueeze(0)

    with torch.no_grad():
        output = MODEL(tensor)
        probabilities = torch.softmax(output, dim=1)[0]
        confidence, index = torch.max(probabilities, dim=0)

    label = CONFIG["class_names"][index.item()]

    return label, confidence.item()


# ---------------------------------------------------------
# Qwen explanation
# ---------------------------------------------------------

def explain_with_qwen(
    image_bytes,
    detected_label,
    confidence,
    language,
):
    api_key = __import__("os").getenv("HF_TOKEN")

    if not api_key:
        raise RuntimeError("HF_TOKEN is not available.")

    client = OpenAI(
        base_url="https://router.huggingface.co/v1",
        api_key=api_key,
    )

    encoded = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:image/jpeg;base64,{encoded}"

    selected_language = LANGUAGE_NAMES.get(language, "English")

    if "__" in detected_label:
        crop, problem = detected_label.split("__", 1)
    else:
        crop = detected_label
        problem = "Needs confirmation"

    prompt = f"""
You are a careful agricultural assistant for farmers.

The image classifier has already predicted:

Crop: {crop}
Possible Problem: {problem}
Model Confidence: {confidence:.0%}

IMPORTANT RULES:

1. Treat the classifier's crop and disease as weak, fallible hints, not confirmed facts.
   Do not repeat a label as a diagnosis unless the visible evidence supports it.
2. Assess image quality first. If the photo is blurry, out of focus, too dark, overexposed,
   shadowed, or framed too closely, name the exact limitation in SYMPTOMS and do not infer
   a disease from unclear details.
3. A close-up of one leaf alone cannot establish a systemic or field-wide problem. If the
   whole plant or affected-versus-healthy plant pattern is missing, describe only visible
   signs, choose INSUFFICIENT_CONTEXT, say the cause is uncertain, and ask for a
   whole-plant and nearby-field photo.
4. Do not infer crop identity or a disease that the image cannot support. Keep the
   classifier's numeric confidence separate from certainty in the explanation.
5. Do not name or recommend a pesticide. Before any chemical use, require a local
   agriculture officer to verify that the local product label lists the exact crop and
   target and confirms harvest and re-entry intervals.
6. Give simple, low-risk farmer-friendly actions and no doses or mixing instructions.
7. Respond ONLY in {selected_language}.

Return ONLY these five sections, with these exact English section names:

ASSESSMENT:
SUPPORTED or INSUFFICIENT_CONTEXT

SEVERITY:
...

SYMPTOMS:
- Describe visible signs separately from suspected causes and flag photo-quality limits.

ACTIONS:
- Give safe observations or request the missing whole-plant/field context.

TIP:
- Remind the farmer to verify any product with a local officer and its local label.

Do not write Crop, Possible Problem, or Confidence.
Do not write any section names in Telugu or Hindi.
Do not mention pesticide names, chemical doses, or application schedules.
"""

    response = client.chat.completions.create(
        model="Qwen/Qwen3-VL-30B-A3B-Instruct",
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": data_url
                        },
                    },
                    {
                        "type": "text",
                        "text": prompt,
                    },
                ],
            }
        ],
    )

    return response.choices[0].message.content.strip()


# ---------------------------------------------------------
# Main Crop Health function
# ---------------------------------------------------------

# ---------------------------------------------------------
# Image Type Gate
# ---------------------------------------------------------

def check_if_plant_image(image_bytes):
    api_key = os.getenv("HF_TOKEN")

    if not api_key:
        return None

    try:
        client = OpenAI(
            base_url="https://router.huggingface.co/v1",
            api_key=api_key,
        )

        encoded = base64.b64encode(image_bytes).decode("utf-8")
        data_url = f"data:image/jpeg;base64,{encoded}"

        prompt = """
Look carefully at this image.

Determine whether the image clearly contains a real crop, plant,
leaf, fruit, stem, or other visible plant material.

Return ONLY ONE of these exact answers:

PLANT_IMAGE

or

NOT_PLANT_IMAGE

Rules:
- A clear crop leaf or plant = PLANT_IMAGE
- A field/crop containing visible plants = PLANT_IMAGE
- A close-up plant disease image = PLANT_IMAGE
- Person, face, animal, vehicle, building, document, screenshot,
  food dish, random object, or unrelated image = NOT_PLANT_IMAGE
- If you are uncertain whether it is a plant image = NOT_PLANT_IMAGE
"""

        response = client.chat.completions.create(
            model="Qwen/Qwen3-VL-30B-A3B-Instruct",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": data_url
                            },
                        },
                        {
                            "type": "text",
                            "text": prompt,
                        },
                    ],
                }
            ],
        )

        answer = response.choices[0].message.content.strip().upper()

        if "NOT_PLANT_IMAGE" in answer:
            return False

        if "PLANT_IMAGE" in answer:
            return True

        return None

    except Exception as error:
        print("PLANT IMAGE CHECK ERROR:", repr(error))
        return None

def analyze_crop_image(
    image_bytes,
    mime_type="image/jpeg",
    language="en",
):
    try:
        # First reject images that do not appear to contain a plant.
        plant_check = check_if_plant_image(image_bytes)

        if plant_check is False:
            return (
                "This doesn't appear to be a crop or plant image. "
                "Please upload a clear photo of a crop leaf or plant."
            )

        # When the vision check is temporarily unavailable, continue with
        # AgroMind and return an uncertainty result if confidence is too low.

        detected_label, confidence = predict_crop_disease(image_bytes)

        # Low-confidence result: do not pretend to know the diagnosis.
        if confidence < 0.60:
            return (
                "Crop analysis is uncertain.\n\n"
                "Please upload a clearer photo showing the affected "
                "leaves and the whole plant if possible."
            )

        try:
            explanation = explain_with_qwen(
                image_bytes=image_bytes,
                detected_label=detected_label,
                confidence=confidence,
                language=language,
            )

            return format_result(explanation, detected_label, confidence, language)

        except Exception as error:
            print("QWEN ERROR:", repr(error))
            fallback_text = build_local_explanation(detected_label, language)
            return format_result(fallback_text, detected_label, confidence, language)

    except Exception as error:
        print("AGROMIND ERROR:", repr(error))
        raise


def build_local_explanation(detected_label, language):
    if "__" in detected_label:
        _, problem = detected_label.split("__", 1)
    else:
        problem = detected_label.lower()

    if problem == "healthy":
        if language == "te":
            return """SEVERITY: తక్కువ
SYMPTOMS:
- ఆకులు సాధారణంగా కనిపిస్తాయి
- తీవ్ర రంగు మార్పులు లేదా కుళ్ళిపోవడం లేదు
ACTIONS:
- నీరు మరియు పోషకాలను సమతులంగా ఇవ్వండి
- మొక్కలను నిత్యం పరిశీలించండి
TIP:
- పడిపోతున్న ఆకులను తొలగించి మంచి వాతావరణాన్ని నిర్వహించండి"""
        if language == "hi":
            return """SEVERITY: कम
SYMPTOMS:
- पत्तियां सामान्य दिखती हैं
- कोई गंभीर रंग परिवर्तन या सड़न नहीं
ACTIONS:
- पानी और पोषक तत्व संतुलित रखें
- पौधों की नियमित जांच करें
TIP:
- गिरती पत्तियां हटाकर अच्छा वायु-संचार बनाए रखें"""
        return """SEVERITY: Low
SYMPTOMS:
- Leaves appear normal
- No major discoloration or rotting
ACTIONS:
- Keep watering and nutrients balanced
- Inspect the plant regularly
TIP:
- Remove fallen leaves and maintain good airflow"""

    if language == "te":
        return """SEVERITY: మధ్యస్థం
SYMPTOMS:
- ఆకులపై మచ్చలు లేదా రంగు మార్పులు ఉన్నాయా చూడండి
- తెగులు ఆకుల నుండి ఇతర భాగాలకు फैलే అవకాశం ఉంది
ACTIONS:
- తీవ్రంగా ప్రభావితమైన ఆకులను తొలగించండి
- మొక్కల మధ్య వాతావరణం బాగా ఉండేలా చూసుకోండి
- స్థానిక వ్యవసాయ శాఖ సలహా తీసుకోండి
TIP:
- నిటారుగా నీరు పోయడం మరియు పంటను క్రమం తప్పకుండా పరిశీలించడం మానుకోండి"""
    if language == "hi":
        return """SEVERITY: मध्यम
SYMPTOMS:
- पत्तियों पर धब्बे या रंग बदलने की जांच करें
- रोग आसपास की पत्तियों तक फैल सकता है
ACTIONS:
- अधिक प्रभावित पत्तियां हटाएं
- पौधों के बीच हवा का अच्छा संचार रखें
- स्थानीय कृषि विशेषज्ञ से सलाह लें
TIP:
- पत्तियों को सीधे गीला करने से बचें और पौधे नियमित रूप से जांचें"""
    return """SEVERITY: Moderate
SYMPTOMS:
- Check leaves for spots or discoloration
- The problem may spread to nearby leaves
ACTIONS:
- Remove severely affected leaves
- Improve airflow around plants
- Consult a local agricultural extension officer
TIP:
- Avoid overhead watering and inspect plants regularly"""


def format_result(raw_text, detected_label, confidence, language):
    labels = OUTPUT_LABELS.get(language, OUTPUT_LABELS["en"])
    names = DISPLAY_NAMES.get(language, DISPLAY_NAMES["en"])

    sections = {
        "assessment": "",
        "severity": "",
        "symptoms": [],
        "actions": [],
        "tip": "",
    }

    current = None

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()

        if not line:
            continue

        upper = line.upper()

        if upper.startswith("ASSESSMENT:"):
            sections["assessment"] = line.split(":", 1)[1].strip().upper()

        elif upper.startswith("SEVERITY:"):
            current = "severity"
            sections["severity"] = line.split(":", 1)[1].strip()

        elif upper.startswith("SYMPTOMS:"):
            current = "symptoms"

        elif upper.startswith("ACTIONS:"):
            current = "actions"

        elif upper.startswith("TIP:"):
            current = "tip"

        elif current == "symptoms":
            sections["symptoms"].append(line.lstrip(chr(92) + "- ").strip())

        elif current == "actions":
            sections["actions"].append(line.lstrip(chr(92) + "- ").strip())

        elif current == "tip":
            if sections["tip"]:
                sections["tip"] += " " + line.lstrip(chr(92) + "- ").strip()
            else:
                sections["tip"] = line.lstrip(chr(92) + "- ").strip()

    if "__" in detected_label:
        crop_key, problem_key = detected_label.split("__", 1)
    else:
        crop_key = detected_label
        problem_key = "needs_confirmation"

    if sections["assessment"] != "SUPPORTED":
        result = [
            f"{labels['severity']}: {sections['severity'] or names.get('needs_confirmation', 'Needs confirmation')}",
            "",
            f"{labels['symptoms']}:",
        ]
        result.extend(f"- {item}" for item in sections["symptoms"])
        result.extend([
            "",
            f"{labels['action']}:",
        ])
        result.extend(f"- {item}" for item in sections["actions"])
        result.extend([
            "",
            f"{labels['tip']}:",
            f"- {sections['tip'] or names.get('needs_confirmation', 'Needs confirmation')}",
        ])
        return "\n".join(result)

    crop = names.get(crop_key.lower(), crop_key)
    problem = names.get(problem_key.lower(), problem_key)

    result = [
        f"{labels['crop']}: {crop}",
        f"{labels['problem']}: {problem}",
        f"{labels['confidence']}: {confidence:.0%}",
        f"{labels['severity']}: {sections['severity'] or names.get('needs_confirmation', 'Needs confirmation')}",
        "",
        f"{labels['symptoms']}:",
    ]

    for item in sections["symptoms"]:
        result.append(f"- {item}")

    result.extend([
        "",
        f"{labels['action']}:",
    ])

    for item in sections["actions"]:
        result.append(f"- {item}")

    result.extend([
        "",
        f"{labels['tip']}:",
        f"- {sections['tip'] or names.get('needs_confirmation', 'Needs confirmation')}",
    ])

    return "\n".join(result)









