import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProtocolFormWizard, {
    getAutosaveKey,
    initialProtocolFormState,
    STEP_LABELS,
    type ProtocolFormPayload,
} from "@/components/protocol-form-wizard";

const USER_ID = "user-a-1111";
const AUTOSAVE_KEY = getAutosaveKey(USER_ID);

const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();
const mockOnSubmit = jest.fn<Promise<void>, [ProtocolFormPayload]>();

jest.mock("sonner", () => ({
    toast: {
        success: (...args: unknown[]) => mockToastSuccess(...args),
        error: (...args: unknown[]) => mockToastError(...args),
    },
}));

jest.mock("@/lib/uploadthing-client", () => ({
    uploadFile: jest.fn(async (file: File) => {
        const response = await fetch("/api/upload", {
            method: "POST",
            body: file,
        });
        return response.json();
    }),
}));

jest.mock("@/components/protocol-form-fields", () => ({
    ProtocolTextField: ({
                            id,
                            label,
                            value,
                            onChange,
                            required,
                            hint,
                            ...rest
                        }: {
        id: string;
        label: string;
        value?: string;
        onChange: (value: string) => void;
        required?: boolean;
        hint?: string;
        [key: string]: unknown;
    }) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                value={value ?? ""}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                data-testid={`input-${id}`}
                {...rest}
            />
            {hint && <p>{hint}</p>}
        </div>
    ),
    ProtocolTextArea: ({
                           id,
                           label,
                           value,
                           onChange,
                           required,
                           hint,
                           ...rest
                       }: {
        id: string;
        label: string;
        value?: string;
        onChange: (value: string) => void;
        required?: boolean;
        hint?: string;
        [key: string]: unknown;
    }) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <textarea
                id={id}
                value={value ?? ""}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                data-testid={`input-${id}`}
                {...rest}
            />
            {hint && <p>{hint}</p>}
        </div>
    ),
    ProtocolSelectField: ({
                              id,
                              label,
                              value,
                              onChange,
                              options = [],
                              required,
                          }: {
        id: string;
        label: string;
        value?: string;
        onChange: (value: string) => void;
        options?: { value: string; label: string }[];
        required?: boolean;
    }) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <select
                id={id}
                value={value ?? ""}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                data-testid={`input-${id}`}
            >
                <option value="" />
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    ),
    ProtocolDocumentField: ({
                                id,
                                label,
                                value,
                                onChange,
                                hint,
                            }: {
        id: string;
        label: string;
        value?: { url?: string; name?: string };
        onChange: (value: { url: string; name: string }) => void;
        hint?: string;
    }) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <p>PDF uploads are temporarily disabled. Please paste a public URL to the document.</p>
            <input
                id={id}
                value={value?.url ?? ""}
                onChange={(event) =>
                    onChange({ url: event.target.value, name: value?.name ?? "" })
                }
                data-testid={`input-${id}`}
            />
            {hint && <p>{hint}</p>}
        </div>
    ),
}));

function renderWizard(
    props: Partial<React.ComponentProps<typeof ProtocolFormWizard>> = {}
) {
    return render(
        <ProtocolFormWizard
            userId={USER_ID}
            onSubmit={mockOnSubmit}
            isSubmitting={false}
            disabled={false}
            {...props}
        />
    );
}

describe("ProtocolFormWizard", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        window.localStorage.clear();
        window.scrollTo = jest.fn();
        mockOnSubmit.mockResolvedValue(undefined);

        (global as unknown as { fetch: jest.Mock }).fetch = jest.fn();
    });

    it("renders the first step with accessible required controls", () => {
        renderWizard();

        expect(screen.getByText("Step 1 of 18:")).toBeInTheDocument();
        expect(screen.getByLabelText("Protocol title")).toBeRequired();
        expect(screen.getByLabelText("Study type")).toBeRequired();
        expect(screen.getByLabelText("Research field")).toBeRequired();
        expect(screen.getByLabelText("Protocol description")).toBeRequired();
        expect(
            screen.getByRole("progressbar", { name: "Protocol completion" })
        ).toBeInTheDocument();
    });

    it("prefills existing submitted protocol values in edit mode", () => {
        renderWizard({
            initialData: {
                protocolTitle: "Existing protocol title",
                studyType: "Clinical Trial",
                researchField: "Clinical Medicine",
                projectDescription: "Existing protocol description long enough for validation.",
                piFullName: "Dr Existing Investigator",
                piInstitution: "Existing Institution",
                protocolDocument: {
                    url: "https://files.example.org/protocol.pdf",
                    name: "protocol.pdf",
                },
            },
            draftKey: "edit-project-1",
        });

        expect(screen.getByLabelText("Protocol title")).toHaveValue("Existing protocol title");
        expect(screen.getByLabelText("Study type")).toHaveValue("Clinical Trial");
        expect(screen.getByLabelText("Research field")).toHaveValue("Clinical Medicine");
        expect(screen.getByLabelText("Protocol description")).toHaveValue(
            "Existing protocol description long enough for validation.",
        );
        expect(screen.getByLabelText("Complete protocol document")).toHaveValue(
            "https://files.example.org/protocol.pdf",
        );
        expect(screen.queryByRole("button", { name: "Start fresh" })).not.toBeInTheDocument();
    });

    it("exposes all 18 steps and their controls", () => {
        renderWizard();

        STEP_LABELS.forEach((label, index) => {
            fireEvent.click(
                screen.getByRole("button", {
                    name: new RegExp(`Step ${index + 1}: ${label}`),
                })
            );
            expect(
                screen.getByRole("heading", { name: label })
            ).toBeInTheDocument();
        });
        expect(
            screen.getByLabelText(/I confirm that the information/i)
        ).toBeInTheDocument();
    });

    it("validates the current step before continuing", () => {
        renderWizard();

        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        expect(screen.getByRole("alert")).toHaveTextContent(
            "Enter a protocol title"
        );
        expect(screen.getByText("Step 1 of 18:")).toBeInTheDocument();
        expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it("does not submit while an earlier step is incomplete", () => {
        renderWizard();
        fireEvent.click(
            screen.getByRole("button", { name: /Step 18: Review & Submit/ })
        );
        expect(
            screen.getByRole("button", { name: "Submit protocol" })
        ).toBeDisabled();
        expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it("supports multiple specific objectives", () => {
        renderWizard();
        fireEvent.click(
            screen.getByRole("button", { name: /Step 8: Objectives/ })
        );

        expect(screen.getByLabelText("Specific objective 1")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Add objective" }));
        expect(screen.getByLabelText("Specific objective 2")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Specific objective 2"), {
            target: { value: "Measure participant retention" },
        });
        expect(
            screen.getByDisplayValue("Measure participant retention")
        ).toBeInTheDocument();
    });

    it("adds and removes co-investigators", () => {
        renderWizard();
        fireEvent.click(
            screen.getByRole("button", { name: /Step 3: Co-Investigators/ })
        );

        expect(screen.getByText("No co-investigators added")).toBeInTheDocument();
        fireEvent.click(
            screen.getByRole("button", { name: "Add co-investigator" })
        );
        expect(
            screen.getByRole("group", { name: "Co-investigator 1" })
        ).toBeInTheDocument();
        fireEvent.click(
            screen.getByRole("button", { name: "Remove co-investigator 1" })
        );
        expect(screen.getByText("No co-investigators added")).toBeInTheDocument();
    });

    it("saves manually and autosaves every 30 seconds", () => {
        jest.useFakeTimers();
        const setItem = jest.spyOn(Storage.prototype, "setItem");
        renderWizard();

        fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
        expect(setItem).toHaveBeenCalledWith(AUTOSAVE_KEY, expect.any(String));
        expect(mockToastSuccess).toHaveBeenCalledWith("Draft saved successfully");

        setItem.mockClear();
        act(() => {
            jest.advanceTimersByTime(30_000);
        });
        expect(setItem).toHaveBeenCalledWith(AUTOSAVE_KEY, expect.any(String));
        jest.useRealTimers();
    });

    it("restores and clears a compatible saved draft", () => {
        window.localStorage.setItem(
            AUTOSAVE_KEY,
            JSON.stringify({
                ...initialProtocolFormState,
                protocolTitle: "Restored protocol",
            })
        );
        renderWizard();

        expect(
            screen.getByText("A saved draft has been restored.")
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Protocol title")).toHaveValue(
            "Restored protocol"
        );
        fireEvent.click(screen.getByRole("button", { name: "Start fresh" }));
        expect(screen.getByLabelText("Protocol title")).toHaveValue("");
        expect(window.localStorage.getItem(AUTOSAVE_KEY)).toBeNull();
    });

    it("scopes the autosave key to the current user id", () => {
        renderWizard();
        fireEvent.change(screen.getByLabelText("Protocol title"), {
            target: { value: "Scoped draft" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

        const stored = window.localStorage.getItem(AUTOSAVE_KEY);
        expect(stored).not.toBeNull();
        expect(JSON.parse(stored!).protocolTitle).toBe("Scoped draft");
        expect(window.localStorage.getItem("cnersh-protocol-draft")).toBeNull();
    });

    it("keeps protocol PDF uploads disabled and allows a document URL", () => {
        renderWizard();
        expect(
            screen.getByText(/PDF uploads are temporarily disabled/i)
        ).toBeInTheDocument();
        expect(screen.getByTestId("input-protocolDocument")).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("calls onSubmit with a normalized payload when the form is complete", async () => {
        const completeDraft = {
            ...initialProtocolFormState,
            protocolTitle: "Community malaria prevention study",
            studyType: "Public Health Research",
            researchField: "Public Health",
            projectDescription:
                "A community study evaluating a malaria prevention strategy.",
            piFullName: "Dr Alice Nkeng",
            piInstitution: "University of Yaounde",
            piEmail: "alice@example.com",
            piQualification: "MD",
            studySummaryEnglish:
                "This study evaluates a community malaria prevention strategy.",
            researchBackground:
                "Malaria remains a substantial health burden in the proposed study communities.",
            studyRationale:
                "Evidence is needed to guide local prevention programs.",
            mainResearchQuestion:
                "Does the intervention reduce malaria incidence?",
            generalObjective:
                "Evaluate the effect of the malaria prevention intervention.",
            specificObjectives: [
                "Measure malaria incidence after implementation.",
            ],
            literatureReview:
                "Published studies support community prevention, but local implementation evidence remains limited.",
            methodStudyType: "Cohort",
            studyLocation: "Yaounde",
            targetPopulation: "Community residents",
            sampleSize: "250",
            dataCollectionMethods:
                "Trained staff will administer structured questionnaires.",
            dataAnalysisPlan:
                "Regression models will estimate adjusted intervention effects.",
            participantProtection:
                "Participation is voluntary and withdrawal is permitted at any time.",
            confidentialityMeasures:
                "Records will use study IDs and encrypted access-controlled storage.",
            potentialRisks:
                "Minimal interview discomfort will be mitigated by trained staff.",
            expectedBenefits:
                "The study may improve future community prevention services.",
            dataCollectionToolsDescription:
                "A structured questionnaire and case report form will be used.",
            totalBudget: "1200000",
            budgetCurrency: "XAF",
            authorizationInstitution: "University of Yaounde",
        };
        window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(completeDraft));
        renderWizard();
        fireEvent.click(
            screen.getByRole("button", { name: /Step 18: Review & Submit/ })
        );
        fireEvent.click(
            screen.getByLabelText(/I confirm that the information/i)
        );
        fireEvent.click(
            screen.getByRole("button", { name: "Submit protocol" })
        );

        await waitFor(() => expect(mockOnSubmit).toHaveBeenCalledTimes(1));
        expect(mockOnSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                title: completeDraft.protocolTitle,
                category: completeDraft.studyType,
                location: completeDraft.studyLocation,
                budget: "1200000 XAF",
                objectives: expect.stringContaining(
                    "Measure malaria incidence"
                ),
                formData: expect.objectContaining({
                    piFullName: "Dr Alice Nkeng",
                    confirmed: true,
                }),
            })
        );
    });

    it("disables the submit button and shows a spinner while isSubmitting", () => {
        const completeDraft = {
            ...initialProtocolFormState,
            protocolTitle: "Test protocol",
            studyType: "Clinical Trial",
            researchField: "Public Health",
            projectDescription: "A description long enough to pass validation.",
            piFullName: "Dr X",
            piInstitution: "Inst",
            piEmail: "x@example.com",
            piQualification: "MD",
            studySummaryEnglish: "An English summary long enough to pass.",
            researchBackground: "Background long enough to pass validation.",
            studyRationale: "Rationale that passes validation length checks.",
            mainResearchQuestion: "What is the effect?",
            generalObjective: "Assess the effect of the intervention.",
            specificObjectives: ["Measure the primary outcome."],
            literatureReview:
                "A review of the literature long enough to pass validation.",
            methodStudyType: "Cohort",
            studyLocation: "Site",
            targetPopulation: "Adults",
            sampleSize: "100",
            dataCollectionMethods: "Questionnaires will be administered.",
            dataAnalysisPlan: "Regression will be used for analysis.",
            participantProtection: "Participation is fully voluntary.",
            confidentialityMeasures: "Data will be stored encrypted.",
            potentialRisks: "Minimal risks.",
            expectedBenefits: "Potential benefits include policy insight.",
            dataCollectionToolsDescription:
                "Structured questionnaire and CRF will be used.",
            totalBudget: "1000",
            budgetCurrency: "XAF",
            authorizationInstitution: "Inst",
            confirmed: true,
        };
        window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(completeDraft));
        renderWizard({ isSubmitting: true });
        fireEvent.click(
            screen.getByRole("button", { name: /Step 18: Review & Submit/ })
        );

        const submit = screen.getByRole("button", { name: /Submitting/i });
        expect(submit).toBeDisabled();
        expect(submit).toHaveAttribute("aria-busy", "true");
    });

    it("disables the submit button when the disabled prop is set", () => {
        const completeDraft = {
            ...initialProtocolFormState,
            protocolTitle: "Test protocol",
            studyType: "Clinical Trial",
            researchField: "Public Health",
            projectDescription: "A description long enough to pass validation.",
            piFullName: "Dr X",
            piInstitution: "Inst",
            piEmail: "x@example.com",
            piQualification: "MD",
            studySummaryEnglish: "An English summary long enough to pass.",
            researchBackground: "Background long enough to pass validation.",
            studyRationale: "Rationale that passes validation length checks.",
            mainResearchQuestion: "What is the effect?",
            generalObjective: "Assess the effect of the intervention.",
            specificObjectives: ["Measure the primary outcome."],
            literatureReview:
                "A review of the literature long enough to pass validation.",
            methodStudyType: "Cohort",
            studyLocation: "Site",
            targetPopulation: "Adults",
            sampleSize: "100",
            dataCollectionMethods: "Questionnaires will be administered.",
            dataAnalysisPlan: "Regression will be used for analysis.",
            participantProtection: "Participation is fully voluntary.",
            confidentialityMeasures: "Data will be stored encrypted.",
            potentialRisks: "Minimal risks.",
            expectedBenefits: "Potential benefits include policy insight.",
            dataCollectionToolsDescription:
                "Structured questionnaire and CRF will be used.",
            totalBudget: "1000",
            budgetCurrency: "XAF",
            authorizationInstitution: "Inst",
            confirmed: true,
        };
        window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(completeDraft));
        renderWizard({ disabled: true });
        fireEvent.click(
            screen.getByRole("button", { name: /Step 18: Review & Submit/ })
        );

        expect(
            screen.getByRole("button", { name: "Submit protocol" })
        ).toBeDisabled();
    });

    it("does not load another user's draft", () => {
        window.localStorage.setItem(
            getAutosaveKey("user-b-2222"),
            JSON.stringify({
                ...initialProtocolFormState,
                protocolTitle: "User B's protocol",
            })
        );
        renderWizard();

        expect(screen.getByLabelText("Protocol title")).toHaveValue("");
        expect(
            screen.queryByText("A saved draft has been restored.")
        ).not.toBeInTheDocument();
    });
});