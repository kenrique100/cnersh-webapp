# CNERSH Protocol Submission — Developer Test Pack

**Purpose:** Repeatable end-to-end manual QA data for the 18-stage protocol submission wizard.  
**Target:** `master` implementation of `src/components/protocol-form-wizard.tsx`, `src/components/protocol-form-fields.tsx`, `src/components/project-submit-client.tsx`, `src/app/actions/project.ts`, and the protocol submit route.  
**Data classification:** Entirely fictional synthetic test data. Do not treat it as a real study, a real institution's authorization, or evidence of ethics approval.

## 1. How to use this pack

1. Use a dedicated test applicant account with the normal applicant role. Do not use an administrator or secretariat account: the submission action explicitly rejects those roles.
2. Open the authenticated protocol submission page.
3. Enter the sample answers below, stage by stage. The matching JSON fixture is in `protocol-submission-fixture.json`; it mirrors the form's current field keys and can be used by developers when preparing browser automation or controlled test state.
4. For each document field, upload a real test PDF that you create or provide. The fixture deliberately leaves document references empty; never fabricate UploadThing URLs, file IDs, receipts, approvals, or signatures.
5. Save a draft, reload the page, and verify all text, arrays, and uploaded document references restore.
6. Complete the final confirmation and submit once. Record the tracking code and verify the protocol detail page.
7. Repeat the negative, boundary, duplicate, and upload tests in Section 5. Use a separate test account or clean test database state for duplicate-submission cases.

### Test-study scenario

A fictional, multicentre, observational public-health study titled **“Prevalence and factors associated with delayed diagnosis of hypertension among adults attending primary healthcare facilities in the Centre Region of Cameroon: a cross-sectional study.”**

The scenario is deliberately low-risk and non-interventional: it involves adult participants, routine blood-pressure measurements and a structured questionnaire. It does not administer medication, alter clinical care, collect biological specimens, or recruit children. It is suitable for exercising ordinary form fields; it is not a substitute for a real protocol or a determination of risk by CNERSH.

**Synthetic study facts**
- Sponsor/funder: Centre for Community Health Research (fictional).
- Coordinating institution: Institut de Santé Communautaire de Yaoundé (fictional).
- Principal investigator: Dr. Mireille Nguema (fictional).
- Study sites: three fictional primary healthcare facilities in Yaoundé and its surrounding Centre Region communities.
- Planned sample: 420 adults aged 18 years and older.
- Planned field period: 1 March 2027 to 31 August 2027.
- Currency: XAF.
- Funding: fictional institutional research grant.
- All names, institutions, contact details, sites, budgets, dates, and study results in this pack are invented.

## 2. The 18 stages — field-by-field test data

The stage names below are the exact labels currently declared in `STEP_LABELS`. “Required by current client validation” means the wizard's `validateStep` function blocks progression if the condition is not met. Optional fields can still be important for scientific or ethics review.

### Stage 1 of 18 — Protocol Info

**Purpose:** Identify the study and provide its master protocol document.

| Field | Synthetic test value |
|---|---|
| Protocol title | Prevalence and factors associated with delayed diagnosis of hypertension among adults attending primary healthcare facilities in the Centre Region of Cameroon: a cross-sectional study |
| Study type | Observational Study |
| Research field | Public Health |
| Protocol description | A multicentre cross-sectional study assessing the prevalence of previously undiagnosed or delayed-diagnosis hypertension among adults attending selected primary healthcare facilities in the Centre Region of Cameroon. Trained study staff will administer a structured questionnaire and measure blood pressure using validated automated devices. No treatment will be assigned and clinical care will remain the responsibility of the participant's treating team. |
| Complete protocol document | Upload the master protocol PDF supplied by the user. |

**Current validation:** Title at least 5 characters; study type selected; research field selected; description at least 20 characters. The document URL is checked for URL syntax if populated, but the current client validator does not require a document to be attached.

**PDF to provide:** `01_Master_Research_Protocol.pdf`. Include title page, version number/date, investigators and affiliations, protocol synopsis, background, rationale, research question, objectives, design, setting, eligibility, recruitment, procedures, sample-size rationale, analysis plan, ethics, data management, dissemination, references, and appendices. Include version control and page numbering. Upload the final approved-for-submission draft, not a blank template.

### Stage 2 of 18 — Principal Investigator

**Purpose:** Identify the accountable lead investigator and their professional capacity.

| Field | Synthetic test value |
|---|---|
| Full name | Dr. Mireille Nguema |
| Institution | Institut de Santé Communautaire de Yaoundé (fictional) |
| Department | Department of Epidemiology and Biostatistics |
| Email address | mireille.nguema.test@example.org |
| Telephone | +237 600 000 101 (reserved fictional test number) |
| Highest qualification | Doctor of Medicine; Master of Public Health |
| Research experience (years) | 8 |
| Curriculum vitae | Upload the PI's supplied CV PDF. |

**Current validation:** Name and institution at least 2 characters; syntactically valid email; qualification at least 2 characters; experience cannot be negative. CV URL syntax is checked only if a URL exists; CV upload is not mandatory in current client validation.

**PDF to provide:** `02_PI_CV.pdf`. Include education, current appointment, relevant employment, research experience, ethics/GCP training where applicable, selected publications, professional registrations where relevant, date, and signature if the institution requires it. Redact personal identifiers not needed for review.

### Stage 3 of 18 — Co-Investigators

**Purpose:** Record all other investigators and their responsibilities.

Add these fictional entries:

| Field | Co-investigator 1 | Co-investigator 2 |
|---|---|---|
| Full name | Dr. Alain Tchana | Ms. Solange Mvondo |
| Institution | Institut de Santé Communautaire de Yaoundé (fictional) | Institut de Santé Communautaire de Yaoundé (fictional) |
| Email address | alain.tchana.test@example.org | solange.mvondo.test@example.org |
| Study role | Site coordination and clinical oversight | Data management and quality assurance |

Add both entries using **Add co-investigator**. Also test removing the second entry and adding it again.

**Current validation:** Zero co-investigators is explicitly allowed. If an entry is added, each entry must have a name and institution of at least 2 characters and a valid email. Role is optional. There is no CV upload control for co-investigators in the current rendered stage, despite CV properties existing in the internal type.

**Supporting PDFs to prepare if required by the committee:** `03_CoInvestigator_CVs.pdf` (one CV per investigator, clearly labelled) and relevant training certificates. These are not separate upload fields in this stage; place them in Additional Documents if appropriate.

### Stage 4 of 18 — Sponsor / Funding

**Purpose:** Disclose financial and material support and possible sponsor influence.

| Field | Synthetic test value |
|---|---|
| Sponsor or funder name | Centre for Community Health Research (fictional) |
| Sponsor country | Cameroon |
| Funding source type | Non-profit |
| Funding amount | 12,500,000 |
| Currency | XAF |
| Funding award or declaration | Upload the funding award/declaration PDF if available. |

**Current validation:** Funding amount may be blank; if entered it cannot be negative. Funding-document URL syntax is checked only if populated. The sponsor and funding fields are not required by the current client validator.

**PDF to provide:** `04_Funding_Award_or_Self_Funding_Declaration.pdf`. It should identify the funder, award/reference number, amount and currency, covered costs, payment schedule, restrictions, sponsor responsibilities, publication/data-access rights, and any conflicts of interest. For self-funded/unfunded research, provide a signed declaration explaining this and the source of resources rather than inventing a grant.

### Stage 5 of 18 — Study Summary

**Purpose:** Give reviewers a concise plain-language summary.

**Study summary in English (required):**

“This study will estimate how common delayed recognition of high blood pressure is among adults attending selected primary healthcare facilities in the Centre Region of Cameroon. Adults aged 18 years or older who attend participating facilities during the study period may be invited. After the study is explained and written consent is obtained, participants will answer a short questionnaire and have their blood pressure measured using a validated automated device. The study will not provide experimental treatment or change routine care. The information may help health services improve screening and timely referral. Participation is voluntary, and declining will not affect care.”

**Résumé de l'étude en français (recommended):**

“Cette étude évaluera la fréquence du dépistage tardif de l'hypertension artérielle chez les adultes fréquentant certains établissements de soins de santé primaires dans la région du Centre au Cameroun. Les adultes âgés d'au moins 18 ans pourront être invités à participer. Après une explication de l'étude et l'obtention du consentement éclairé écrit, les participants répondront à un questionnaire et leur pression artérielle sera mesurée à l'aide d'un appareil automatisé validé. L'étude ne prévoit aucun traitement expérimental et ne modifiera pas les soins habituels. Les résultats pourraient contribuer à améliorer le dépistage et l'orientation des patients. La participation est volontaire et le refus n'aura aucune incidence sur les soins.”

**Keywords:** hypertension, delayed diagnosis, screening, primary healthcare, Cameroon, cross-sectional study.

**Current validation:** English summary at least 20 characters. French summary and keywords are optional in client validation.

**PDF:** No separate summary PDF field exists. Ensure the summaries are consistent with the master protocol and participant-facing information sheets.

### Stage 6 of 18 — Background

**Research background and introduction (required):**

“Hypertension is a major risk factor for cardiovascular and renal disease. Many people with elevated blood pressure remain unaware of their condition, particularly where routine screening and continuity of primary care are inconsistent. Delayed recognition can postpone counselling, clinical assessment and treatment. Primary healthcare facilities provide an important opportunity to identify adults who may have undiagnosed elevated blood pressure. However, local evidence describing the frequency of delayed recognition and its associated factors in the selected Centre Region facilities is limited. This study will use a standardised cross-sectional approach to describe the problem in the participating facilities.”

**Study rationale (required):**

“Facility-level evidence can help health managers identify gaps in screening and referral. A consistent estimate, accompanied by information on access, prior screening and relevant participant characteristics, may guide practical service improvements. The study is designed to observe existing care and will not delay or replace clinical assessment.”

**Current validation:** Background at least 20 characters; rationale at least 10 characters.

**PDF:** No separate background upload field. The master protocol should contain a properly referenced and current background section. Do not insert fabricated prevalence figures or citations.

### Stage 7 of 18 — Research Question

| Field | Synthetic test value |
|---|---|
| Main research question (required) | Among adults attending the selected primary healthcare facilities in the Centre Region of Cameroon, what proportion have evidence of hypertension that was not previously diagnosed or was recognised only after a delay, and which participant or health-service factors are associated with this outcome? |
| Research hypothesis (optional) | Adults with fewer prior blood-pressure screening opportunities and greater barriers to accessing routine primary care may have higher odds of delayed recognition of hypertension. |

**Current validation:** Main research question at least 10 characters. Hypothesis is optional, particularly for exploratory or qualitative work.

**PDF:** No separate upload. The research question and any hypothesis must align with the objectives, variables, sample-size approach and analysis plan in the master protocol.

### Stage 8 of 18 — Objectives

**General objective (required):**

“To estimate the prevalence of delayed recognition of hypertension and identify associated participant and health-service factors among adults attending selected primary healthcare facilities in the Centre Region of Cameroon.”

**Specific objectives (enter as separate objective rows):**
1. “Estimate the proportion of eligible adult participants with measured elevated blood pressure who report no previous diagnosis of hypertension.”
2. “Describe participants' prior blood-pressure screening and healthcare-seeking history.”
3. “Assess the association between selected sociodemographic characteristics and delayed recognition of hypertension.”
4. “Assess the association between healthcare access and prior screening opportunities and delayed recognition.”
5. “Describe referral advice provided when study measurements indicate a need for clinical follow-up.”

**Current validation:** General objective at least 10 characters and at least one specific objective at least 5 characters. The UI supports adding/removing objective rows. Empty extra rows do not satisfy the requirement.

**PDF:** No separate upload. Confirm that each objective has a corresponding variable, data source and planned analysis in the protocol.

### Stage 9 of 18 — Literature Review

**Literature review (required; at least 50 characters):**

“Published public-health research identifies hypertension as an important contributor to preventable cardiovascular morbidity. Evidence from community and facility settings shows that awareness and control depend on access to screening, continuity of care, health literacy and availability of appropriate services. The magnitude of undiagnosed or late-recognised hypertension varies by population and setting, so estimates from other countries should not be assumed to represent the selected facilities in Cameroon. This study will interpret its findings in relation to relevant WHO guidance, peer-reviewed epidemiological studies and current national policies. The final protocol should include a transparent search approach and references that can be independently verified.”

**Key references:** Enter one verified citation per line. For a test run, use references you have independently checked; do not submit fabricated article titles, authors, journal details, DOIs or statistics. A developer may use clearly labelled placeholder references in a local-only fixture, but must replace them before any real submission.

**Current validation:** Literature review at least 50 characters. References are optional in the current client validator.

**PDF:** No separate upload field. References may be included in the master protocol bibliography. Attach full-text papers only if requested and permitted by copyright/licensing and committee instructions.

### Stage 10 of 18 — Methodology

| Field | Synthetic test value |
|---|---|
| Study design | Cross-sectional |
| Study location | Three selected primary healthcare facilities in Yaoundé and surrounding Centre Region communities, Cameroon (fictional test sites) |
| Planned start date | 2027-03-01 |
| Planned end date | 2027-08-31 |
| Target population | Adults aged 18 years and older attending the participating primary healthcare facilities during the recruitment period |
| Sample size | 420 |
| Sampling method | Consecutive recruitment of eligible consenting adults during defined clinic sessions, with recruitment logs and monitoring by site |
| Inclusion criteria | Age 18 years or older; attendance at a participating facility during recruitment; able to understand an approved study information sheet in a language offered by the study; able and willing to provide informed consent |
| Exclusion criteria | Younger than 18 years; unable to complete the consent process and no approved consent pathway applies; too clinically unwell to participate at the time of approach; previously enrolled in this study |
| Data collection methods | Trained research staff will screen eligibility, explain the study, obtain written consent, administer a structured questionnaire, and measure blood pressure using a validated automated device and a standardised resting protocol. Clinical care and referral decisions remain with the facility's authorised clinicians. |
| Data analysis plan | Describe the sample using counts, proportions and appropriate summary statistics. Estimate the proportion meeting the study's prespecified operational definition with confidence intervals. Use prespecified bivariate and multivariable analyses to examine associations, report effect estimates with confidence intervals, assess missingness and model assumptions, and avoid causal claims from cross-sectional data. Statistical code and a de-identified analysis dataset will be retained under the approved data-management plan. |

**Current validation:** Design selected; location at least 2 characters; target population at least 5 characters; sample size at least 1; end date must not precede start date when both dates are entered; data collection methods and analysis plan at least 10 characters. Sampling method and inclusion/exclusion criteria are optional in client validation.

**PDF:** No separate methodology upload field. The master protocol should give enough detail for reproducibility: design, setting, dates, eligibility, recruitment, sample-size assumptions/calculation, variables, operational definitions, measurement procedures, quality assurance, data management, statistical methods and handling of missing data.

### Stage 11 of 18 — Ethics

**Participant protection (required):**

“Participation will be voluntary. Trained staff will explain the study before any study-specific procedure and obtain informed consent before collecting questionnaire responses or study measurements. Refusal or withdrawal will not affect access to routine healthcare. Participants with concerning measurements will be directed promptly to the responsible clinical team according to the facility's approved clinical pathway. Study procedures will not replace clinical diagnosis or treatment.”

**Confidentiality and data protection (required):**

“Each participant will be assigned a study code. Direct identifiers will be kept separate from research data, with access limited to authorised staff. Electronic records will be stored in access-controlled systems and any paper records in locked storage. Data exports for analysis will be coded and shared only with authorised recipients under documented agreements. The retention period, destruction process, access log and any cross-border transfer arrangements will follow the final approved protocol and applicable requirements.”

**Potential risks and mitigation (required):**

“Potential risks include temporary discomfort from the blood-pressure cuff, inconvenience, and a possible concern about privacy. Staff will use a private setting where feasible, explain that a measurement is not a definitive diagnosis, minimise collection of identifying information, and refer participants with concerning results to qualified clinical staff. No experimental treatment is administered.”

**Expected benefits (required):**

“Participants may not receive a direct medical benefit. The study may contribute evidence to improve screening and referral practices. Any clinically relevant measurement will be communicated through the facility's approved clinical pathway without promising a diagnosis or treatment benefit from research participation.”

**Vulnerable populations (optional):**

“The study is intended to enrol adults aged 18 years and older who can provide informed consent. Children are excluded. If a participant's decision-making capacity is uncertain, recruitment will pause and the study team will follow the protocol and committee-approved consent safeguards; no substitute consent process will be assumed without prior approval.”

**Compensation and reimbursements (optional):**

“No payment will be offered for participation. Any reimbursement of reasonable transport costs, if later proposed, will be described in the protocol and reviewed by the ethics committee before implementation. No reimbursement amount is assumed in this test scenario.”

**Current validation:** Participant protection at least 10 characters; confidentiality measures at least 10; potential risks at least 5; expected benefits at least 5. Vulnerability and compensation fields are optional.

**PDF:** No dedicated ethics narrative PDF field. The master protocol must explain risk classification, consent, privacy, safety/referral, withdrawal, vulnerable groups, compensation, adverse-event handling if relevant, and ethics approvals. Do not claim approval has already been granted.

### Stage 12 of 18 — Consent Documents

Upload the language versions that are actually applicable to the study population. For this test scenario prepare all four so all four upload controls can be exercised:

| Upload field | File to provide | Required contents |
|---|---|---|
| Participant information sheet (English) | `05A_Participant_Information_Sheet_EN.pdf` | Study purpose, why invited, procedures and duration, foreseeable risks/discomforts, possible benefits/no guaranteed benefit, confidentiality, voluntary participation, withdrawal, contacts for study questions and participant-rights/ethics concerns, costs/reimbursements, and what happens to data/specimens. |
| Participant information sheet (French) | `05B_Participant_Information_Sheet_FR.pdf` | Accurate French equivalent of the approved English information, using understandable language and matching the actual study procedures. |
| Informed consent form (English) | `05C_Informed_Consent_Form_EN.pdf` | Participant confirmation of understanding and voluntary agreement, consent statements appropriate to data use, participant signature/date, person obtaining consent signature/date, and impartial witness/interpreter fields where applicable. |
| Informed consent form (French) | `05D_Informed_Consent_Form_FR.pdf` | Accurate French equivalent of the English form, with equivalent signature/date and witness/interpreter provisions. |

**Current validation:** All four document URLs are checked for valid URL syntax only when present. The current client validator does not require any of these files. If a waiver of consent is proposed, it must be explicitly justified in the protocol and approved by CNERSH; do not use an empty consent upload as an implied waiver.

**PDF quality checks:** readable text, complete pages, version/date on every document, matching protocol title/version, consistent contact details, no contradictory study duration or risk statements, and translations reviewed by a competent person. Supply separate English and French PDFs, not a combined scan with illegible pages.

### Stage 13 of 18 — Data Collection Tools

| Field | Synthetic test value |
|---|---|
| Description of data collection tools (required) | A structured interviewer-administered questionnaire will capture age band, sex, relevant medical history, prior blood-pressure screening, awareness of hypertension, healthcare access and selected behavioural factors. A standardised case-report form will record study code, consent status, date/site, blood-pressure readings and referral advice. The questionnaire and case-report form will be piloted for clarity before study launch. |
| Questionnaires, interview guides, or case report forms | Upload the final blank data collection instrument PDF. |

**Current validation:** Description at least 10 characters. The instrument document URL is checked only if populated; upload is not required by client validation.

**PDF to provide:** `06_Data_Collection_Tools.pdf`. Include blank questionnaire, interviewer instructions, case-report form, variable definitions, response options, skip logic, measurement recording fields and version/date. Do not include real participant data or completed identifiable forms.

### Stage 14 of 18 — Budget

| Field | Synthetic test value |
|---|---|
| Total study budget | 12500000 |
| Currency | XAF |
| Detailed budget | Upload the itemised budget PDF. |

**Illustrative budget breakdown for the attached test PDF only (XAF):**
- Personnel and field supervision: 4,000,000
- Training and pilot testing: 1,000,000
- Local transport and site visits: 2,000,000
- Blood-pressure devices and consumables: 1,500,000
- Printing and data collection materials: 750,000
- Data management and analysis: 1,500,000
- Dissemination and reporting: 750,000
- Contingency: 1,000,000
- **Total: 12,500,000 XAF**

**Current validation:** Total budget must be present and numeric value must not be negative. Currency is selected from XAF, USD, EUR or GBP. Budget PDF URL syntax is checked only if populated.

**PDF to provide:** `07_Detailed_Budget_XAF.pdf`. Show line items, units, quantities, unit costs, totals, currency, justification, funding source and any in-kind contribution. Ensure the arithmetic equals the amount entered in the form. The figures above are synthetic test values only.

### Stage 15 of 18 — Authorization

| Field | Synthetic test value |
|---|---|
| Authorizing institution | Institut de Santé Communautaire de Yaoundé (fictional) |
| Authorizing official | Director of Research (fictional role; no real person's signature) |
| Institutional authorization letter | Upload the institution's signed authorization letter when you provide it. |

**Current validation:** Authorizing institution at least 2 characters. Authorization letter URL syntax is checked only if populated; the current client validator does not require the letter. Authorizing official is optional in client validation.

**PDF to provide:** `08_Institutional_Authorization_Letter.pdf`. It should be on official institutional letterhead, identify the protocol by exact title/version, name the PI and host site, state what institutional permission is granted, identify any conditions, include an authorised signatory's name/title/signature and date, and provide a verifiable institutional contact. A developer test must use a clearly marked synthetic/sample letter, not imitate a real signature or seal. Obtain genuine authorization before any real submission or study activity.

### Stage 16 of 18 — Additional Documents

Upload only documents relevant to the design and jurisdiction. The current wizard displays seven optional upload controls:

| Upload field | Suggested file name | What the PDF should contain / when relevant |
|---|---|---|
| Investigator's brochure | `09_Investigator_Brochure.pdf` | Product characteristics, nonclinical/clinical evidence, known and potential risks, handling instructions, and safety updates. Usually relevant when a study involves an investigational product; not normally applicable to this non-interventional test scenario. |
| Participant insurance certificate | `10_Participant_Insurance.pdf` | Insurer, policy number, insured study/institution, coverage period, covered participant injuries, exclusions and claims contact. Provide only where required/applicable. |
| Protocol error insurance | `11_Protocol_Error_Insurance.pdf` | Policy or institutional coverage for errors/negligence if such a separate document is required. Clarify scope and exclusions; do not substitute it for participant injury coverage. |
| End-of-trial agreement | `12_End_of_Trial_Agreement.pdf` | Sponsor/institution responsibilities for close-out, final reporting, participant follow-up, data retention and post-study obligations, where applicable. |
| Foreign ethics approval | `13_Foreign_Ethics_Approval.pdf` | Actual approval letter from the named foreign ethics committee, including committee name, reference, protocol version, decision date and conditions. Only upload if another jurisdiction's review applies. |
| Material transfer agreement | `14_Material_Transfer_Agreement.pdf` | Material description, origin/destination, permitted use, custody, transfer, storage, return/destruction, intellectual property and compliance terms. Only relevant if materials/specimens are transferred. |
| Data sharing agreement | `15_Data_Sharing_Agreement.pdf` | Parties, data categories, purpose, permitted users, safeguards, retention/deletion, onward transfer, breach response, publication and responsibilities. Only relevant if data are shared under an agreement. |

**Current validation:** These documents are optional. The client validator only checks URL syntax if a document reference exists. The UI explicitly says to add only documents that apply.

**Important:** For this synthetic observational study, an investigator brochure, foreign approval, material transfer agreement and end-of-trial agreement may be not applicable. Do not create false documents merely to make the form appear complete. If not applicable, leave the corresponding field empty and record the rationale in the protocol or a not-applicable note where committee guidance requests it.

### Stage 17 of 18 — Payment Proof

| Field | Synthetic test value |
|---|---|
| Payment reference | TEST-CNERSH-FEE-2027-0001 (fictional; do not use as a real transaction reference) |
| Payment date | 2027-02-15 |
| Payment receipt | Leave empty until the user supplies a genuine test receipt PDF. |

**Current validation:** Payment receipt URL syntax is checked only if a URL is present. The client validator does not require payment reference, payment date or receipt. The UI explicitly says to leave the receipt blank if payment is not yet required.

**PDF to provide:** `16_Payment_Receipt.pdf`. It should be a genuine receipt from the authorised payment channel, with payer/reference, amount, currency, date, transaction identifier and recipient/fee purpose. Mask unrelated account information. Never fabricate a receipt or use the synthetic reference above as proof of payment. Confirm the current CNERSH fee and payment instructions from official committee guidance before a real payment.

### Stage 18 of 18 — Review & Submit

Before checking the confirmation box, inspect:
- Protocol title, study type and description.
- PI name, institution, email and CV attachment.
- Co-investigator entries and roles, if applicable.
- Sponsor/funding declaration and budget consistency.
- English and French summaries.
- Background, rationale, research question and hypothesis.
- General and specific objectives.
- Literature review and verifiable references.
- Methodology, recruitment, sample, eligibility, dates and analysis.
- Risk, benefit, consent, confidentiality and participant-protection plan.
- Applicable language versions of information sheets and consent forms.
- Data collection tools.
- Budget and institutional authorization.
- Additional supporting documents or documented reasons for non-applicability.
- Payment status and receipt, where payment is required.
- Every uploaded PDF opens, is legible, is the intended version, and has not been accidentally removed.

**Confirmation statement shown by the application:**

“I confirm that the information in this submission is complete and accurate, that all required institutional permissions have been obtained, and that the study will not begin before ethics clearance.”

**Current validation:** The checkbox must be checked. The final submit button is disabled if any of the 18 stages fails the current client-side validator. On successful submission the API should create a protocol, return a tracking code, clear the saved draft, show a success notification and navigate to the protocol detail page.

**Do not tick the confirmation for a real study unless the statement is true.** This fixture is for controlled testing only.

## 3. PDF inventory for the developer and user

The user will provide the actual files. No PDFs are included in this pack.

| No. | PDF file | Needed for test? | Primary stage |
|---:|---|---|---:|
| 1 | `01_Master_Research_Protocol.pdf` | Yes — main upload flow | 1 |
| 2 | `02_PI_CV.pdf` | Recommended upload test | 2 |
| 3 | `03_CoInvestigator_CVs.pdf` | Optional supporting file; no dedicated control in stage 3 | 16 |
| 4 | `04_Funding_Award_or_Self_Funding_Declaration.pdf` | Optional, depending on funding | 4 |
| 5 | `05A_Participant_Information_Sheet_EN.pdf` | Prepare if English-speaking participants are included | 12 |
| 6 | `05B_Participant_Information_Sheet_FR.pdf` | Prepare if French-speaking participants are included | 12 |
| 7 | `05C_Informed_Consent_Form_EN.pdf` | Prepare if English consent is used | 12 |
| 8 | `05D_Informed_Consent_Form_FR.pdf` | Prepare if French consent is used | 12 |
| 9 | `06_Data_Collection_Tools.pdf` | Yes for complete instrument upload test | 13 |
| 10 | `07_Detailed_Budget_XAF.pdf` | Recommended | 14 |
| 11 | `08_Institutional_Authorization_Letter.pdf` | Recommended; use only a genuine signed letter in real review | 15 |
| 12 | `09_Investigator_Brochure.pdf` | Only if an investigational product makes it applicable | 16 |
| 13 | `10_Participant_Insurance.pdf` | If required/applicable | 16 |
| 14 | `11_Protocol_Error_Insurance.pdf` | If required/applicable | 16 |
| 15 | `12_End_of_Trial_Agreement.pdf` | If required/applicable | 16 |
| 16 | `13_Foreign_Ethics_Approval.pdf` | If another ethics review applies | 16 |
| 17 | `14_Material_Transfer_Agreement.pdf` | If specimens/materials are transferred | 16 |
| 18 | `15_Data_Sharing_Agreement.pdf` | If data sharing requires an agreement | 16 |
| 19 | `16_Payment_Receipt.pdf` | Only if payment is due for the test/submission | 17 |

### PDF acceptance checklist

For each file supplied:
- It is a genuine PDF, not a renamed Word document or image with a `.pdf` extension.
- It opens in a standard PDF reader and all pages render.
- Text is selectable/searchable where possible; scans are upright, sharp and complete.
- No blank, duplicate, missing or cut-off pages.
- Title, protocol version and date match the form and master protocol.
- Signatures, dates, letterhead and stamps are present only when genuine and required.
- No password protection that prevents committee review, unless the upload workflow explicitly supports it.
- No unnecessary participant identifiers or unrelated sensitive information.
- File name is descriptive and does not contain unusual characters.
- The current app's document picker accepts PDF only. The configured document policy is 16 MB per file; UploadThing account/plan limits and deployment configuration can impose additional constraints. Do not assume unlimited upload size.
- A successful upload should display the file name; remove/re-upload should work; after draft restore, the file reference should still be present and openable.

## 4. Current implementation rules to test against

These are observations from the current source, not general CNERSH policy:

- There are exactly 18 wizard stages, indexed 0–17 in code.
- The wizard autosaves to browser local storage every 30 seconds and has a manual Save draft control.
- Draft keys are scoped to the authenticated user ID.
- The form restores nested document objects and investigator/objective arrays.
- Protocol document upload uses UploadThing and the `protocol-submission` purpose.
- The current protocol document input has `accept=".pdf,application/pdf"`.
- The upload policy lists `application/pdf` for the document category and configures 16 MiB. Provider/account limits may differ.
- A completed upload is stored in form state as `url`, `name`, and `fileId`.
- The top-level submission sends a compact project payload plus the complete form state in `formData`.
- The server action validates the top-level payload shape and JSON serialisability. It does not re-run every wizard field's detailed client-side validation.
- Submission is restricted to applicant accounts; admin and secretariat roles are rejected.
- The submission action uses an idempotency key, rejects an already active protocol for the same applicant, and rejects a duplicate title for that applicant.
- When a reviewer is available, the protocol is auto-assigned; otherwise it remains submitted for manual assignment.
- Successful submission returns a tracking code and the client navigates to the created protocol.

## 5. End-to-end and negative QA scenarios

Record browser, environment, build/commit, test account role, test date, result, and screenshot/log reference for each scenario.

| ID | Scenario | Test action | Expected result |
|---|---|---|---|
| E2E-01 | Happy path | Complete all 18 stages with the synthetic answers and supplied test PDFs | Every stage validates; final review appears; submit succeeds once; tracking code shown; detail page opens. |
| E2E-02 | Empty first stage | Leave title, study type, field and description blank; Continue | Stay on stage 1 and show all applicable validation messages. |
| E2E-03 | Minimum lengths | Test title 4 then 5 chars; description 19 then 20 chars | Below minimum blocks; at minimum passes other checks. |
| E2E-04 | Invalid PI email | Enter `not-an-email` | Stage 2 blocked with email error. |
| E2E-05 | Negative PI experience | Enter -1 | Stage 2 blocked. |
| E2E-06 | No co-investigators | Leave list empty | Stage 3 may be skipped. |
| E2E-07 | Invalid co-investigator | Add entry with missing name/institution or invalid email | Stage 3 blocked and identifies entry. |
| E2E-08 | Funding boundaries | Leave amount blank, then enter -1, then 0 | Blank and zero are accepted by current validation; negative is rejected. |
| E2E-09 | Summary boundary | English summary 19 then 20 characters | 19 rejected; 20 accepted. |
| E2E-10 | Background/rationale | Background 19 chars; rationale 9 chars | Blocked until both minimums met. |
| E2E-11 | Research question | Enter fewer than 10 chars | Blocked. |
| E2E-12 | Objectives | Leave all objective rows blank; then enter one 5-character objective | Empty rejected; one non-empty objective passes. |
| E2E-13 | Literature review | Enter 49 then 50 characters | 49 rejected; 50 accepted. |
| E2E-14 | Methodology dates | End date before start date | Blocked. Also test missing required design/location/population/sample/methods/analysis. |
| E2E-15 | Ethics minimums | Remove one required ethics explanation | Stage 11 blocked. |
| E2E-16 | Consent documents absent | Leave all four uploads blank | Current client validation allows progression; record this as current behaviour, not proof that a real application is complete. |
| E2E-17 | Tools description | Leave blank or enter fewer than 10 chars | Blocked until minimum met. Tool PDF itself is not required by current client validation. |
| E2E-18 | Budget | Leave total blank, enter -1, then 0 | Blank and negative rejected; zero currently passes. |
| E2E-19 | Authorization | Leave institution blank | Blocked. Authorization letter is not required by current client validation. |
| E2E-20 | Additional documents | Leave all optional docs empty | Stage may pass. |
| E2E-21 | Payment | Leave receipt/reference/date empty | Stage may pass. |
| E2E-22 | Final attestation | Leave confirmation unchecked | Submit blocked; check it and confirm button enables if all stages pass. |
| E2E-23 | Draft restore | Enter data, upload at least two PDFs, wait for autosave or Save draft, reload | Text, co-investigators, objectives, URLs, file names and file IDs restore. |
| E2E-24 | Draft isolation | Save under account A; sign out and sign in as account B | Account B must not load account A's draft. |
| E2E-25 | Remove file | Upload a PDF, remove it, save/reload | Document reference clears and remains cleared. |
| E2E-26 | Replace file | Upload PDF A then upload PDF B in same field | Form state references only the latest chosen file; verify old object lifecycle/cleanup separately. |
| E2E-27 | Wrong file type | Try .docx, .png, .txt, renamed non-PDF | Picker should filter where supported; client/server must reject unsupported MIME/signature. |
| E2E-28 | Oversize file | Try a PDF above configured/provider limit | Clear failure feedback; form remains usable; no false success state. |
| E2E-29 | Corrupt PDF | Upload truncated or invalid PDF | Upload/provider or server validation rejects it; no valid file reference saved. |
| E2E-30 | Duplicate click | Double-click Submit or replay same idempotency key | Only one protocol created; second request is treated as in progress or returns stored idempotent response. |
| E2E-31 | Existing active protocol | Submit another protocol from applicant with active protocol | Duplicate response and navigation to existing protocol; no second active protocol. |
| E2E-32 | Duplicate title | Submit same title again after first protocol is no longer active | Duplicate-title response; no duplicate record. |
| E2E-33 | Unauthorized role | Attempt API submission as admin or secretariat | Rejected with unauthorized response. |
| E2E-34 | API schema | Send malformed JSON, missing title/category, extra top-level property, invalid idempotency UUID | Route/action rejects invalid payload; no partial project record. |
| E2E-35 | Network failure | Simulate upload interruption and submission API timeout | Error shown; no phantom file or success; retry behaviour is safe. |
| E2E-36 | Reviewer assignment | Submit when eligible reviewer exists, then in isolated state with no reviewer | First case creates pending COI assignment; second remains submitted for manual assignment and notifies admins. |

### Upload-specific assertions

1. Select a small, valid PDF and confirm the picker receives the file.
2. Observe an uploading state and ensure the control cannot start duplicate concurrent upload for the same field.
3. On success, verify the file name is shown and form state contains the provider-returned URL, name and file ID.
4. On failure, verify a readable error appears and the field does not claim a file was uploaded.
5. Remove the document and verify all three properties are cleared.
6. Reload after autosave and verify the stored reference is restored. Then open the stored URL in the expected access context.
7. Check the upload router's after-upload validation and storage metadata. A browser success alone does not prove the server accepted a valid PDF.
8. Confirm the PDF can be retrieved by an authorised reviewer and that the access behaviour matches the intended deployment policy.
9. Test actual provider limits on the connected UploadThing account; never claim a provider plan limit was bypassed.
10. Test storage cleanup for files uploaded to a draft that is abandoned or whose file is replaced. A client-side remove action may clear form state without deleting the stored object; verify whether cleanup exists.

## 6. Important gaps and questions surfaced by source inspection

These should be treated as QA findings to investigate, not silently described as completed functionality:

1. **Optional-document acceptance:** Current client validation treats many document fields as optional: master protocol, PI CV, consent forms, data-collection tools PDF, detailed budget, authorization letter, additional documents and payment receipt. The developer must confirm the actual committee's required-document matrix and decide which fields should block submission.
2. **Payment validation:** Payment reference and payment date are not required by the current client validator; the receipt is optional. Confirm whether payment is required at this stage and under what exceptions.
3. **Server-side deep validation:** The submit action validates the outer payload schema but does not reproduce all 18 per-stage client checks. A direct API request may therefore bypass client-only field requirements. Add server-side schema validation before treating the wizard as robust.
4. **URL-oriented remnants:** Some validation messages and helper text still refer to document URLs even though the user-facing entry control is now a file picker. Align labels, hints and errors with file upload behaviour.
5. **Co-investigator CVs:** The internal co-investigator type has CV URL/name properties, but the current stage UI only renders name, institution, email and role. Confirm whether individual CV uploads are required and add fields only after confirming the committee's requirements.
6. **Upload lifecycle:** Confirm that deleting/replacing a file from a draft also removes or safely retains the provider object. Avoid orphaned uploads.
7. **File-size truthfulness:** The app's document policy is 16 MiB per file; the actual UploadThing plan and runtime config may enforce a lower limit. The interface must report the real configured constraint.
8. **PDF integrity:** Confirm the upload router's MIME and magic-byte checks execute on the actual protocol-upload path. Do not infer robust PDF parsing or malware scanning from the presence of a helper function alone.
9. **Ethics completeness:** The wizard's minimum character checks only prove that text was entered. They do not establish adequate consent, risk minimisation, scientific validity, privacy, local permissions, or regulatory compliance.
10. **No ethics approval implied:** A successful web submission means the platform accepted the application. It does not mean CNERSH approved the research or that recruitment may begin.

## 7. Completion record

For each test run, complete the following in the developer's issue or QA report:

- Environment / deployment URL:
- Git commit SHA:
- Browser and version:
- Applicant test account identifier (do not put passwords or secrets in the report):
- UploadThing app/environment:
- PDF files used and byte sizes:
- 18-stage happy path: PASS / FAIL
- Draft save/restore: PASS / FAIL
- Upload success/failure/remove/reload: PASS / FAIL
- API/server validation: PASS / FAIL
- Duplicate/idempotency checks: PASS / FAIL
- Reviewer assignment: PASS / FAIL
- Defects with reproduction steps:
- Screenshots/log references:
- Tester and date:

**Exit criteria:** Do not mark protocol submission as fully tested until the happy path, all 18 stage validations, upload edge cases, draft restore, server/API validation, duplicate protection and post-submit routing have been exercised in a non-production test environment.
