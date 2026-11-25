# MediBot – AI Healthcare Chatbot

## About the Project
MediBot is an AI-based healthcare information chatbot developed to provide users with general health information based on their reported symptoms.

The system uses a symptom dataset to identify relevant information and provides general health guidance through a web-based interface.

**Note:** MediBot is an educational project and does not provide confirmed medical diagnoses or replace professional medical advice.

## Technologies Used
- Python
- Flask
- HTML, CSS and JavaScript
- MySQL
- SQLAlchemy
- Pandas
- spaCy
- Hugging Face Transformers

## Features
- AI healthcare chatbot interface
- Symptom-based information retrieval
- Patient registration and management
- Patient consultation history
- MySQL database integration
- Dashboard for patient and consultation information

## Installation and Setup

1. Clone this repository:
   ```bash
   git clone https://github.com/YOUR-USERNAME/MediBot-AI-Healthcare-Chatbot.git
   ```

2. Navigate to the project directory:
   ```bash
   cd MediBot-AI-Healthcare-Chatbot
   ```

3. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Create a `.env` file and configure your local MySQL database credentials.

6. Create the MySQL database:
   ```sql
   CREATE DATABASE medibot;
   ```

7. Run the application:
   ```bash
   python backend_flask.py
   ```

8. Open your browser:
   `http://127.0.0.1:5000`

## Developer
Computer Engineering Mini Project