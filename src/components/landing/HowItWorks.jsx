const steps = [
  {
    code: "01",
    stage: "TRIGGER",
    title: "Initiate Request",
    description:
      "Select an emergency category or use the rapid five-tap silent SOS shortcut without completing a registration step.",
  },
  {
    code: "02",
    stage: "LOCATION",
    title: "Share Coordinates",
    description:
      "Browser geolocation attaches exact latitude and longitude, with manual address entry supported when GPS is unavailable.",
  },
  {
    code: "03",
    stage: "TRIAGE",
    title: "Staff Review",
    description:
      "Authorized hospital coordinators inspect your incident severity, clinical notes, and allergies in the priority queue.",
  },
  {
    code: "04",
    stage: "DISPATCH",
    title: "Assign Unit",
    description:
      "Staff confirm a receiving hospital and assign an available ambulance vehicle along with driver contact information.",
  },
  {
    code: "05",
    stage: "HANDOVER",
    title: "ER Preparation",
    description:
      "Both the patient and the receiving hospital view live dispatch status updates through arrival and completion.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-20 border-y border-border bg-secondary/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2.5">
              Dispatch Workflow
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Five transparent steps from SOS to ER handover
            </h2>
          </div>
          <p className="text-sm text-muted-foreground max-w-sm">
            Every status change is recorded on the server by authorized hospital staff rather than automated timers.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {steps.map((step) => (
            <div
              key={step.code}
              className="clinical-surface p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    STEP {step.code}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-secondary border border-border text-muted-foreground">
                    {step.stage}
                  </span>
                </div>

                <h3 className="text-base font-semibold mb-2">{step.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
