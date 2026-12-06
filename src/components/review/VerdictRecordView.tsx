import { assessmentDimensions, auditById, type VerdictRecord } from "@/data/review";

const sections: [keyof VerdictRecord, string][] = [
  ["grounds", "Grounds"],
  ["unresolved", "Unresolved issues"],
  ["requiredRevisions", "Required revisions"],
  ["evidenceLimits", "Limits of the evidence"],
  ["reassessmentConditions", "Conditions for reassessment"],
];

/** One verdict with every reason attached. Used on archive pages and as the template shown on the review page. */
export function VerdictRecordView({ r }: { r: VerdictRecord }) {
  const dim = assessmentDimensions.find((d) => d.id === r.dimension);
  return (
    <article className="brackets p-5">
      <p className="nav-mono text-muted">{auditById.get(r.auditId)?.name ?? r.auditId} · {dim?.name} · {r.date}</p>
      <p className="nav-mono mt-2 text-blue">[ {r.verdict} ]</p>
      <dl className="mt-3 space-y-2 text-sm">
        {sections.map(([k, label]) => {
          const items = r[k] as string[];
          return (
            <div key={k}>
              <dt className="font-medium">{label}</dt>
              <dd className="text-muted">{items.length ? <ul className="list-dash">{items.map((x) => <li key={x}>{x}</li>)}</ul> : "None recorded."}</dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}
