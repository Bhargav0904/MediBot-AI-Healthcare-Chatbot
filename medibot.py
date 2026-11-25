from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, date
import pandas as pd
import spacy
from transformers import pipeline, AutoTokenizer
import re
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import URL

# Project directory
BASE_DIR = Path(__file__).resolve().parent

CSV_PATH = BASE_DIR / "symptom_disease.csv"

df = pd.read_csv(CSV_PATH)

df.columns = df.columns.str.strip().str.lower()

df = df.fillna("")

print("Healthcare dataset loaded successfully!")
print("Total symptom records:", len(df))

# Load environment variables
load_dotenv(BASE_DIR / ".env", override=True)


# Database configuration
DB_USER = os.getenv("MEDIBOT_DB_USER", "root")
DB_PASSWORD = os.getenv("MEDIBOT_DB_PASSWORD", "")
DB_HOST = os.getenv("MEDIBOT_DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("MEDIBOT_DB_PORT", "3306")
DB_NAME = os.getenv("MEDIBOT_DB_NAME", "medibot")

# Create Flask application FIRST
app = Flask(__name__)

# MySQL connection
database_url = URL.create(
    drivername="mysql+pymysql",
    username=DB_USER,
    password=DB_PASSWORD,
    host=DB_HOST,
    port=DB_PORT,
    database=DB_NAME
)

app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


# ============================================================
# DATABASE MODELS
# ============================================================

class Patient(db.Model):
    __tablename__ = "patients"

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(db.String(100), nullable=False)

    age = db.Column(db.Integer, nullable=False)

    gender = db.Column(db.String(20), nullable=False)

    phone = db.Column(db.String(20), nullable=True)

    email = db.Column(db.String(120), nullable=True)

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    # One patient can have many medical history records
    medical_history = db.relationship(
        "MedicalHistory",
        backref="patient",
        lazy=True,
        cascade="all, delete-orphan"
    )


class MedicalHistory(db.Model):
    __tablename__ = "medical_history"

    id = db.Column(db.Integer, primary_key=True)

    patient_id = db.Column(
        db.Integer,
        db.ForeignKey("patients.id"),
        nullable=False
    )

    symptom = db.Column(
        db.String(500),
        nullable=False
    )

    disease = db.Column(
        db.String(200),
        nullable=False
    )

    advice = db.Column(
        db.String(1000),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )


# ============================================================
# CREATE DATABASE
# ============================================================

with app.app_context():
    db.create_all()


# ============================================================
# LOAD NLP MODEL
# ============================================================

print("Loading spaCy model...")

try:
    nlp = spacy.load("en_core_web_sm")
    print("spaCy model loaded successfully.")
except Exception as e:
    print("Error loading spaCy model.")
    print(e)
    nlp = None


# ============================================================
# LOAD DATASET
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

csv_path = os.path.join(
    BASE_DIR,
    "symptom_disease.csv"
)

try:

    df = pd.read_csv(csv_path)

    print("Dataset loaded successfully.")
    print("Dataset rows:", len(df))

except Exception as e:

    print("Error loading symptom_disease.csv")
    print(e)

    df = pd.DataFrame(
        columns=[
            "symptom",
            "disease",
            "advice"
        ]
    )


# ============================================================
# LOAD AI MODEL
# ============================================================

print("Loading AI model...")

model_name = "distilgpt2"

try:

    tokenizer = AutoTokenizer.from_pretrained(
        model_name
    )

    chatbot = pipeline(
        "text-generation",
        model=model_name,
        tokenizer=tokenizer
    )

    print("AI model loaded successfully.")

except Exception as e:

    print("Error loading AI model.")
    print(e)

    tokenizer = None
    chatbot = None


# ============================================================
# NLP FUNCTIONS
# ============================================================

def extract_keywords(text):

    if not text:
        return []

    text = text.lower().strip()

    if nlp is None:
        return re.findall(r"\b[a-z]+\b", text)

    doc = nlp(text)

    keywords = []

    for token in doc:

        if (
            not token.is_stop
            and not token.is_punct
            and token.is_alpha
            and len(token.text) > 2
        ):

            keywords.append(token.lemma_.lower())

    return list(set(keywords))


# ============================================================
# DATASET SEARCH
# ============================================================

def get_dataset_info(keywords, user_input=""):

    if df.empty:
        return []

    matches = []

    user_input = user_input.lower()

    for _, row in df.iterrows():

        symptom = str(row.get("symptom", "")).strip().lower()

        if not symptom or symptom == "nan":
            continue

        # Exact phrase matching instead of partial substring matching
        pattern = r"\b" + re.escape(symptom) + r"\b"

        if re.search(pattern, user_input):

            matches.append({
                "symptom": row.get("symptom", ""),
                "disease": row.get("disease", ""),
                "advice": row.get("advice", "")
            })

    # Remove duplicate matches
    unique_matches = []
    seen = set()

    for item in matches:

        key = (
            str(item["symptom"]).lower(),
            str(item["disease"]).lower()
        )

        if key not in seen:
            seen.add(key)
            unique_matches.append(item)

    return unique_matches



# ============================================================
# HEALTHCARE CHATBOT
# ============================================================

def healthcare_bot(user_input):

    if not user_input or not user_input.strip():

        return "Please describe your symptoms or health-related question."

    keywords = extract_keywords(user_input)

    dataset_info = get_dataset_info(
        keywords,
        user_input
    )

    response = ""

    if dataset_info:

        response += "Based on the symptoms you described:\n\n"

        for item in dataset_info:

            response += (
                f"Symptom: {item['symptom']}\n"
                f"Possible associated condition in dataset: "
                f"{item['disease']}\n"
                f"General advice from dataset: "
                f"{item['advice']}\n\n"
            )

        response += (
            "Please remember that these are dataset-based "
            "possibilities, not confirmed diagnoses. "
            "A healthcare professional must evaluate your symptoms."
        )

    else:

        response = (
            "I couldn't find a sufficiently relevant match "
            "in my healthcare dataset.\n\n"
            "Please provide more details about your symptoms, "
            "such as when they started, how severe they are, "
            "and whether you have any other symptoms.\n\n"
            "I cannot determine a disease without sufficient "
            "information. Please consult a qualified healthcare "
            "professional for an appropriate evaluation."
        )

    response += (
        "\n\nMediBot provides general health information "
        "and is not a medical diagnosis. Please consult a "
        "qualified healthcare professional for medical advice."
    )

    return response


    # --------------------------------------------------------
    # AI RESPONSE
    # --------------------------------------------------------

    if chatbot is not None:

        try:

            response = chatbot(
                prompt,
                max_new_tokens=100,
                do_sample=True,
                temperature=0.7,
                top_k=50,
                top_p=0.9,
                repetition_penalty=1.2,
                pad_token_id=tokenizer.eos_token_id,
                truncation=True
            )

            generated_text = response[0][
                "generated_text"
            ]

            # Remove prompt from generated output
            if generated_text.startswith(prompt):

                generated_text = generated_text[
                    len(prompt):
                ]

            bot_response = generated_text.strip()

        except Exception as e:

            print("AI generation error:", e)

            bot_response = (
                "I could not generate an AI response "
                "right now. Please try again."
            )

    else:

        bot_response = (
            "AI model is currently unavailable. "
            "Please check the model installation."
        )

    disclaimer = (
        "\n\nNote: MediBot provides general health "
        "information and is not a medical diagnosis. "
        "Please consult a qualified healthcare "
        "professional for medical advice."
    )

    return bot_response + disclaimer


# ============================================================
# HOME PAGE
# ============================================================

@app.route("/")
def home():

    return render_template(
        "index.html"
    )


# ============================================================
# CHAT API
# ============================================================

@app.route(
    "/chat",
    methods=["POST"]
)
def chat():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "Request body must contain JSON."
        }), 400

    if "query" not in data:

        return jsonify({
            "error": "Please provide a query."
        }), 400

    user_input = str(
        data["query"]
    ).strip()

    if not user_input:

        return jsonify({
            "error": "Query cannot be empty."
        }), 400

    try:

        bot_response = healthcare_bot(
            user_input
        )

        return jsonify({
            "response": bot_response
        })

    except Exception as e:

        print("Chat error:", e)

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# ADD PATIENT
# ============================================================

@app.route(
    "/patients/add",
    methods=["POST"]
)
def add_patient():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "JSON data is required."
        }), 400

    required_fields = [
        "name",
        "age",
        "gender"
    ]

    for field in required_fields:

        if field not in data:

            return jsonify({
                "error":
                    f"{field} is required."
            }), 400

    try:

        name = str(
            data["name"]
        ).strip()

        age = int(
            data["age"]
        )

        gender = str(
            data["gender"]
        ).strip()

        phone = str(
            data.get("phone", "")
        ).strip()

        email = str(
            data.get("email", "")
        ).strip()

        if not name:

            return jsonify({
                "error":
                    "Patient name cannot be empty."
            }), 400

        if age <= 0 or age > 120:

            return jsonify({
                "error":
                    "Please enter a valid age."
            }), 400

        patient = Patient(

            name=name,

            age=age,

            gender=gender,

            phone=phone,

            email=email

        )

        db.session.add(
            patient
        )

        db.session.commit()

        return jsonify({

            "message":
                "Patient added successfully.",

            "patient": {

                "id": patient.id,

                "name": patient.name,

                "age": patient.age,

                "gender": patient.gender,

                "phone": patient.phone,

                "email": patient.email,

                "created_at":
                    patient.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    )

            }

        }), 201

    except ValueError:

        return jsonify({
            "error":
                "Age must be a number."
        }), 400

    except Exception as e:

        db.session.rollback()

        print("Add patient error:", e)

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# GET ALL PATIENTS
# ============================================================

@app.route(
    "/patients/all",
    methods=["GET"]
)
def get_all_patients():

    try:

        patients = Patient.query.order_by(
            Patient.id.desc()
        ).all()

        result = []

        for patient in patients:

            result.append({

                "id": patient.id,

                "name": patient.name,

                "age": patient.age,

                "gender": patient.gender,

                "phone": patient.phone,

                "email": patient.email,

                "created_at":
                    patient.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    ),

                "consultation_count":
                    len(patient.medical_history)

            })

        return jsonify(result)

    except Exception as e:

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# GET SINGLE PATIENT
# ============================================================

@app.route(
    "/patients/<int:patient_id>",
    methods=["GET"]
)
def get_patient(patient_id):

    patient = Patient.query.get(
        patient_id
    )

    if not patient:

        return jsonify({
            "error":
                "Patient not found."
        }), 404

    return jsonify({

        "id": patient.id,

        "name": patient.name,

        "age": patient.age,

        "gender": patient.gender,

        "phone": patient.phone,

        "email": patient.email,

        "created_at":
            patient.created_at.strftime(
                "%Y-%m-%d %H:%M:%S"
            ),

        "consultations": [

            {

                "id": record.id,

                "symptom": record.symptom,

                "disease": record.disease,

                "advice": record.advice,

                "created_at":
                    record.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    )

            }

            for record in patient.medical_history

        ]

    })


# ============================================================
# DELETE PATIENT
# ============================================================

@app.route(
    "/patients/<int:patient_id>",
    methods=["DELETE"]
)
def delete_patient(patient_id):

    patient = Patient.query.get(
        patient_id
    )

    if not patient:

        return jsonify({
            "error":
                "Patient not found."
        }), 404

    try:

        db.session.delete(
            patient
        )

        db.session.commit()

        return jsonify({
            "message":
                "Patient deleted successfully."
        })

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# ADD MEDICAL HISTORY
# ============================================================

@app.route(
    "/history/add",
    methods=["POST"]
)
def add_history():

    data = request.get_json()

    if not data:

        return jsonify({
            "error":
                "JSON data is required."
        }), 400

    required_fields = [
        "patient_id",
        "symptom",
        "disease",
        "advice"
    ]

    for field in required_fields:

        if field not in data:

            return jsonify({
                "error":
                    f"{field} is required."
            }), 400

    try:

        patient_id = int(
            data["patient_id"]
        )

        patient = Patient.query.get(
            patient_id
        )

        if not patient:

            return jsonify({
                "error":
                    "Patient not found."
            }), 404

        record = MedicalHistory(

            patient_id=patient_id,

            symptom=str(
                data["symptom"]
            ).strip(),

            disease=str(
                data["disease"]
            ).strip(),

            advice=str(
                data["advice"]
            ).strip()

        )

        db.session.add(
            record
        )

        db.session.commit()

        return jsonify({

            "message":
                "Consultation saved successfully.",

            "record": {

                "id": record.id,

                "patient_id":
                    record.patient_id,

                "symptom":
                    record.symptom,

                "disease":
                    record.disease,

                "advice":
                    record.advice,

                "created_at":
                    record.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    )

            }

        }), 201

    except Exception as e:

        db.session.rollback()

        print("History error:", e)

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# GET ALL MEDICAL HISTORY
# ============================================================

@app.route(
    "/history/all",
    methods=["GET"]
)
def get_all_history():

    try:

        records = MedicalHistory.query.order_by(
            MedicalHistory.id.desc()
        ).all()

        result = []

        for record in records:

            result.append({

                "id": record.id,

                "patient_id":
                    record.patient_id,

                "patient_name":
                    record.patient.name,

                "patient_age":
                    record.patient.age,

                "symptom":
                    record.symptom,

                "disease":
                    record.disease,

                "advice":
                    record.advice,

                "created_at":
                    record.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    )

            })

        return jsonify(result)

    except Exception as e:

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# GET HISTORY FOR SPECIFIC PATIENT
# ============================================================

@app.route(
    "/history/patient/<int:patient_id>",
    methods=["GET"]
)
def get_patient_history(patient_id):

    patient = Patient.query.get(
        patient_id
    )

    if not patient:

        return jsonify({
            "error":
                "Patient not found."
        }), 404

    records = MedicalHistory.query.filter_by(
        patient_id=patient_id
    ).order_by(
        MedicalHistory.id.desc()
    ).all()

    result = []

    for record in records:

        result.append({

            "id": record.id,

            "patient_id":
                record.patient_id,

            "patient_name":
                patient.name,

            "symptom":
                record.symptom,

            "disease":
                record.disease,

            "advice":
                record.advice,

            "created_at":
                record.created_at.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )

        })

    return jsonify(result)


# ============================================================
# DASHBOARD STATISTICS
# ============================================================

@app.route(
    "/dashboard/stats",
    methods=["GET"]
)
def dashboard_stats():

    try:

        total_patients = Patient.query.count()

        total_consultations = (
            MedicalHistory.query.count()
        )

        today = date.today()

        today_consultations = 0

        all_records = MedicalHistory.query.all()

        for record in all_records:

            if record.created_at.date() == today:

                today_consultations += 1

        recent_patients = Patient.query.order_by(
            Patient.id.desc()
        ).limit(5).all()

        recent = []

        for patient in recent_patients:

            recent.append({

                "id": patient.id,

                "name": patient.name,

                "age": patient.age,

                "gender": patient.gender,

                "created_at":
                    patient.created_at.strftime(
                        "%Y-%m-%d %H:%M:%S"
                    )

            })

        return jsonify({

            "total_patients":
                total_patients,

            "total_consultations":
                total_consultations,

            "today_consultations":
                today_consultations,

            "recent_patients":
                recent

        })

    except Exception as e:

        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# RUN APPLICATION
# ============================================================

if __name__ == "__main__":

    print()
    print("======================================")
    print("        MEDIBOT HEALTHCARE AI")
    print("======================================")
    print("Server running at:")
    print("http://127.0.0.1:5000")
    print("======================================")
    print()

    app.run(
        debug=True
    )