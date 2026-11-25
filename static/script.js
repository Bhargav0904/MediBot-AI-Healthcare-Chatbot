/* =========================================================
   GLOBAL VARIABLES
========================================================= */

let allPatients = [];

let selectedPatientId = null;

let lastAIResponse = "";


/* =========================================================
   PAGE TITLES
========================================================= */

const pageInformation = {

    dashboard: {

        title: "Dashboard",

        subtitle:
            "Welcome to your healthcare management dashboard."

    },

    consultation: {

        title: "AI Consultation",

        subtitle:
            "Use MediBot for AI-assisted health information."

    },

    patients: {

        title: "Patient Records",

        subtitle:
            "Manage and view registered patient information."

    },

    "add-patient": {

        title: "Add Patient",

        subtitle:
            "Register a new patient in MediBot."

    },

    history: {

        title: "Consultation History",

        subtitle:
            "View previous AI-assisted consultations."

    }

};


/* =========================================================
   PAGE NAVIGATION
========================================================= */

function showPage(pageName) {

    const pages =
        document.querySelectorAll(".page");

    pages.forEach(page => {

        page.classList.remove(
            "active-page"
        );

    });


    const selectedPage =
        document.getElementById(pageName);

    if (selectedPage) {

        selectedPage.classList.add(
            "active-page"
        );

    }


    const navItems =
        document.querySelectorAll(".nav-item");

    navItems.forEach(item => {

        item.classList.remove(
            "active"
        );

        if (
            item.getAttribute("data-page")
            === pageName
        ) {

            item.classList.add(
                "active"
            );

        }

    });


    if (pageInformation[pageName]) {

        document.getElementById(
            "page-title"
        ).textContent =
            pageInformation[pageName].title;


        document.getElementById(
            "page-subtitle"
        ).textContent =
            pageInformation[pageName].subtitle;

    }


    if (pageName === "dashboard") {

        loadDashboard();

    }


    if (pageName === "patients") {

        loadPatients();

    }


    if (pageName === "consultation") {

        loadPatientsForConsultation();

    }


    if (pageName === "history") {

        loadHistory();

    }

}


/* =========================================================
   SIDEBAR NAVIGATION
========================================================= */

document
    .querySelectorAll(".nav-item")
    .forEach(button => {

        button.addEventListener(
            "click",
            function () {

                const page =
                    this.getAttribute(
                        "data-page"
                    );

                showPage(page);

            }
        );

    });


/* =========================================================
   TOAST
========================================================= */

function showToast(message) {

    const toast =
        document.getElementById(
            "toast"
        );

    const toastMessage =
        document.getElementById(
            "toast-message"
        );

    toastMessage.textContent =
        message;

    toast.classList.add(
        "show"
    );

    setTimeout(() => {

        toast.classList.remove(
            "show"
        );

    }, 3000);

}


/* =========================================================
   LOAD DASHBOARD
========================================================= */

async function loadDashboard() {

    try {

        const response =
            await fetch(
                "/dashboard/stats"
            );

        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Unable to load dashboard."
            );

        }


        document.getElementById(
            "total-patients"
        ).textContent =
            data.total_patients;


        document.getElementById(
            "today-consultations"
        ).textContent =
            data.today_consultations;


        document.getElementById(
            "total-consultations"
        ).textContent =
            data.total_consultations;


        renderRecentPatients(
            data.recent_patients
        );

    }

    catch (error) {

        console.error(error);

    }

}


/* =========================================================
   RECENT PATIENTS
========================================================= */

function renderRecentPatients(
    patients
) {

    const container =
        document.getElementById(
            "recent-patients"
        );


    if (
        !patients ||
        patients.length === 0
    ) {

        container.innerHTML = `
            <div class="empty-state">
                No patients registered yet.
            </div>
        `;

        return;

    }


    container.innerHTML =
        patients.map(patient => {

            const initial =
                patient.name
                    .charAt(0)
                    .toUpperCase();


            return `

                <div class="recent-patient">

                    <div class="patient-mini">

                        <div class="avatar">
                            ${initial}
                        </div>

                        <div>

                            <strong>
                                ${escapeHTML(patient.name)}
                            </strong>

                            <small>
                                ${patient.age} years •
                                ${escapeHTML(patient.gender)}
                            </small>

                        </div>

                    </div>

                    <small>
                        ID #${patient.id}
                    </small>

                </div>

            `;

        }).join("");

}


/* =========================================================
   LOAD PATIENTS
========================================================= */

async function loadPatients() {

    const container =
        document.getElementById(
            "patient-grid"
        );


    container.innerHTML = `
        <div class="empty-state">
            Loading patients...
        </div>
    `;


    try {

        const response =
            await fetch(
                "/patients/all"
            );

        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Unable to load patients."
            );

        }


        allPatients = data;

        renderPatients(
            allPatients
        );

    }

    catch (error) {

        console.error(error);

        container.innerHTML = `
            <div class="empty-state">
                Failed to load patients.
            </div>
        `;

    }

}


/* =========================================================
   RENDER PATIENTS
========================================================= */

function renderPatients(
    patients
) {

    const container =
        document.getElementById(
            "patient-grid"
        );


    if (
        !patients ||
        patients.length === 0
    ) {

        container.innerHTML = `
            <div class="empty-state">
                No patients found.
            </div>
        `;

        return;

    }


    container.innerHTML =
        patients.map(patient => {

            const initial =
                patient.name
                    .charAt(0)
                    .toUpperCase();


            return `

                <div class="patient-card">

                    <div class="patient-card-header">

                        <div class="patient-avatar">
                            ${initial}
                        </div>

                        <div>

                            <h3>
                                ${escapeHTML(patient.name)}
                            </h3>

                            <div class="patient-id">
                                Patient ID: #${patient.id}
                            </div>

                        </div>

                    </div>


                    <div class="patient-info">

                        <div class="info-item">

                            <span>
                                Age
                            </span>

                            <strong>
                                ${patient.age}
                            </strong>

                        </div>


                        <div class="info-item">

                            <span>
                                Gender
                            </span>

                            <strong>
                                ${escapeHTML(patient.gender)}
                            </strong>

                        </div>


                        <div class="info-item">

                            <span>
                                Phone
                            </span>

                            <strong>
                                ${escapeHTML(patient.phone || "-")}
                            </strong>

                        </div>


                        <div class="info-item">

                            <span>
                                Consultations
                            </span>

                            <strong>
                                ${patient.consultation_count}
                            </strong>

                        </div>

                    </div>


                    <div class="patient-card-actions">

                        <button
                            class="small-button"
                            onclick="viewPatient(${patient.id})"
                        >
                            View History
                        </button>


                        <button
                            class="small-button"
                            onclick="startPatientConsultation(${patient.id})"
                        >
                            Consult
                        </button>

                    </div>

                </div>

            `;

        }).join("");

}


/* =========================================================
   SEARCH PATIENTS
========================================================= */

function filterPatients() {

    const search =
        document.getElementById(
            "patient-search"
        ).value
        .toLowerCase()
        .trim();


    const filtered =
        allPatients.filter(
            patient =>
                patient.name
                    .toLowerCase()
                    .includes(search)
        );


    renderPatients(
        filtered
    );

}


/* =========================================================
   ADD PATIENT
========================================================= */

async function addPatient(event) {

    event.preventDefault();


    const name =
        document.getElementById(
            "patient-name"
        ).value.trim();


    const age =
        document.getElementById(
            "patient-age"
        ).value;


    const gender =
        document.getElementById(
            "patient-gender"
        ).value;


    const phone =
        document.getElementById(
            "patient-phone"
        ).value.trim();


    const email =
        document.getElementById(
            "patient-email"
        ).value.trim();


    try {

        const response =
            await fetch(
                "/patients/add",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            name: name,

                            age: age,

                            gender: gender,

                            phone: phone,

                            email: email

                        })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Failed to add patient."
            );

        }


        showToast(
            "Patient added successfully!"
        );


        document.getElementById(
            "patient-form"
        ).reset();


        await loadDashboard();

        await loadPatients();

        await loadPatientsForConsultation();


        setTimeout(() => {

            showPage(
                "patients"
            );

        }, 500);

    }

    catch (error) {

        console.error(error);

        showToast(
            error.message
        );

    }

}


/* =========================================================
   LOAD PATIENTS FOR CONSULTATION
========================================================= */

async function loadPatientsForConsultation() {

    try {

        const response =
            await fetch(
                "/patients/all"
            );

        const patients =
            await response.json();


        if (!response.ok) {

            throw new Error(
                patients.error ||
                "Unable to load patients."
            );

        }


        const select =
            document.getElementById(
                "consultation-patient"
            );


        select.innerHTML = `

            <option value="">
                Select a patient
            </option>

        `;


        patients.forEach(
            patient => {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    patient.id;

                option.textContent =
                    `#${patient.id} - ${patient.name} (${patient.age})`;

                select.appendChild(
                    option
                );

            }
        );


        if (selectedPatientId) {

            select.value =
                selectedPatientId;

        }

    }

    catch (error) {

        console.error(error);

    }

}


/* =========================================================
   START CONSULTATION FOR PATIENT
========================================================= */

function startPatientConsultation(
    patientId
) {

    selectedPatientId =
        patientId;

    showPage(
        "consultation"
    );

}


/* =========================================================
   SEND CHAT MESSAGE
========================================================= */

async function sendMessage() {

    const input =
        document.getElementById(
            "chat-input"
        );


    const message =
        input.value.trim();


    if (!message) {

        showToast(
            "Please enter your symptoms."
        );

        return;

    }


    const patientSelect =
        document.getElementById(
            "consultation-patient"
        );


    selectedPatientId =
        patientSelect.value
            ? parseInt(
                patientSelect.value
            )
            : null;


    addUserMessage(
        message
    );


    input.value = "";


    const button =
        document.getElementById(
            "send-button"
        );


    button.disabled = true;

    button.textContent =
        "Thinking...";


    try {

        const response =
            await fetch(
                "/chat",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            query: message

                        })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "AI request failed."
            );

        }


        lastAIResponse =
            data.response;


        addBotMessage(
            data.response
        );


        document.getElementById(
            "consultation-symptoms"
        ).value =
            message;


        document.getElementById(
            "consultation-advice"
        ).value =
            data.response;

    }

    catch (error) {

        console.error(error);

        addBotMessage(
            "Sorry, I could not process your request. Please try again."
        );

    }

    finally {

        button.disabled =
            false;

        button.textContent =
            "Send";

    }

}


/* =========================================================
   USER MESSAGE
========================================================= */

function addUserMessage(
    message
) {

    const chatBox =
        document.getElementById(
            "chat-box"
        );


    chatBox.innerHTML += `

        <div class="user-message">

            <div class="message-content">

                <strong>
                    You
                </strong>

                <p>
                    ${escapeHTML(message)}
                </p>

            </div>

            <div class="message-avatar">
                YOU
            </div>

        </div>

    `;


    scrollChat();

}


/* =========================================================
   BOT MESSAGE
========================================================= */

function addBotMessage(
    message
) {

    const chatBox =
        document.getElementById(
            "chat-box"
        );


    chatBox.innerHTML += `

        <div class="bot-message">

            <div class="message-avatar">
                AI
            </div>

            <div class="message-content">

                <strong>
                    MediBot
                </strong>

                <p>
                    ${escapeHTML(message)}
                </p>

            </div>

        </div>

    `;


    scrollChat();

}


/* =========================================================
   CHAT SCROLL
========================================================= */

function scrollChat() {

    const chatBox =
        document.getElementById(
            "chat-box"
        );


    chatBox.scrollTop =
        chatBox.scrollHeight;

}


/* =========================================================
   SAVE CONSULTATION
========================================================= */

async function saveConsultation() {

    const patientSelect =
        document.getElementById(
            "consultation-patient"
        );


    const patientId =
        patientSelect.value;


    const symptom =
        document.getElementById(
            "consultation-symptoms"
        ).value.trim();


    const disease =
        document.getElementById(
            "consultation-disease"
        ).value.trim();


    const advice =
        document.getElementById(
            "consultation-advice"
        ).value.trim();


    if (!patientId) {

        showToast(
            "Please select a patient."
        );

        return;

    }


    if (!symptom) {

        showToast(
            "Please enter symptoms."
        );

        return;

    }


    if (!disease) {

        showToast(
            "Please enter the condition/disease."
        );

        return;

    }


    if (!advice) {

        showToast(
            "Please provide AI advice."
        );

        return;

    }


    try {

        const response =
            await fetch(
                "/history/add",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            patient_id:
                                parseInt(
                                    patientId
                                ),

                            symptom:
                                symptom,

                            disease:
                                disease,

                            advice:
                                advice

                        })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Unable to save consultation."
            );

        }


        showToast(
            "Consultation saved successfully!"
        );


        document.getElementById(
            "consultation-disease"
        ).value = "";


        document.getElementById(
            "consultation-symptoms"
        ).value = "";


        document.getElementById(
            "consultation-advice"
        ).value = "";


        await loadDashboard();

    }

    catch (error) {

        console.error(error);

        showToast(
            error.message
        );

    }

}


/* =========================================================
   LOAD HISTORY
========================================================= */

async function loadHistory() {

    const container =
        document.getElementById(
            "history-list"
        );


    container.innerHTML = `
        <div class="empty-state">
            Loading history...
        </div>
    `;


    try {

        const response =
            await fetch(
                "/history/all"
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Unable to load history."
            );

        }


        if (
            !data ||
            data.length === 0
        ) {

            container.innerHTML = `
                <div class="empty-state">
                    No consultations have been saved yet.
                </div>
            `;

            return;

        }


        container.innerHTML =
            data.map(record => {

                return `

                    <div class="history-card">

                        <div class="history-header">

                            <div class="history-patient">

                                <div class="avatar">
                                    ${escapeHTML(
                                        record.patient_name
                                            .charAt(0)
                                            .toUpperCase()
                                    )}
                                </div>

                                <div>

                                    <strong>
                                        ${escapeHTML(
                                            record.patient_name
                                        )}
                                    </strong>

                                    <small>
                                        Patient ID #${record.patient_id}
                                    </small>

                                </div>

                            </div>


                            <div class="history-date">

                                ${escapeHTML(
                                    record.created_at
                                )}

                            </div>

                        </div>


                        <div class="history-grid">


                            <div class="history-section">

                                <label>
                                    Symptoms
                                </label>

                                <p>
                                    ${escapeHTML(
                                        record.symptom
                                    )}
                                </p>

                            </div>


                            <div class="history-section">

                                <label>
                                    Condition / Disease
                                </label>

                                <p>
                                    ${escapeHTML(
                                        record.disease
                                    )}
                                </p>

                            </div>


                            <div class="history-section">

                                <label>
                                    AI Advice
                                </label>

                                <p>
                                    ${escapeHTML(
                                        record.advice
                                    )}
                                </p>

                            </div>


                        </div>

                    </div>

                `;

            }).join("");

    }

    catch (error) {

        console.error(error);

        container.innerHTML = `
            <div class="empty-state">
                Failed to load consultation history.
            </div>
        `;

    }

}


/* =========================================================
   VIEW PATIENT
========================================================= */

async function viewPatient(
    patientId
) {

    try {

        const response =
            await fetch(
                `/patients/${patientId}`
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Patient not found."
            );

        }


        showPage(
            "history"
        );


        const container =
            document.getElementById(
                "history-list"
            );


        if (
            !data.consultations ||
            data.consultations.length === 0
        ) {

            container.innerHTML = `

                <div class="history-card">

                    <h3>
                        ${escapeHTML(data.name)}
                    </h3>

                    <p style="margin-top:10px;color:#94a3b8;">
                        No consultation history available
                        for this patient.
                    </p>

                </div>

            `;

            return;

        }


        container.innerHTML =
            data.consultations
                .map(record => {

                    return `

                        <div class="history-card">

                            <div class="history-header">

                                <div class="history-patient">

                                    <div class="avatar">
                                        ${escapeHTML(
                                            data.name
                                                .charAt(0)
                                                .toUpperCase()
                                        )}
                                    </div>

                                    <div>

                                        <strong>
                                            ${escapeHTML(
                                                data.name
                                            )}
                                        </strong>

                                        <small>
                                            Patient ID #${data.id}
                                        </small>

                                    </div>

                                </div>


                                <div class="history-date">

                                    ${escapeHTML(
                                        record.created_at
                                    )}

                                </div>

                            </div>


                            <div class="history-grid">

                                <div class="history-section">

                                    <label>
                                        Symptoms
                                    </label>

                                    <p>
                                        ${escapeHTML(
                                            record.symptom
                                        )}
                                    </p>

                                </div>


                                <div class="history-section">

                                    <label>
                                        Condition / Disease
                                    </label>

                                    <p>
                                        ${escapeHTML(
                                            record.disease
                                        )}
                                    </p>

                                </div>


                                <div class="history-section">

                                    <label>
                                        AI Advice
                                    </label>

                                    <p>
                                        ${escapeHTML(
                                            record.advice
                                        )}
                                    </p>

                                </div>

                            </div>

                        </div>

                    `;

                }).join("");

    }

    catch (error) {

        console.error(error);

        showToast(
            error.message
        );

    }

}


/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeHTML(
    value
) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================================
   INITIAL LOAD
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadDashboard();

        loadPatients();

        loadPatientsForConsultation();

    }
);