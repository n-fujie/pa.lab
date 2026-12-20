import Image from "next/image";
import Link from "next/link";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { PageHeader, Section, Tag } from "@/components/ui";
import { pageMetadata } from "@/lib/metadata";
import publications from "@/data/catalog/publications.json";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return locale === "ja"
    ? pageMetadata(locale, "/capital", "資本論", "マルクス『資本論』第1巻の基本概念を、近未来の労働現場を描いたコンセプト画像で説明する。")
    : pageMetadata(locale, "/capital", "Capital", "The basic concepts of Marx's Capital, Volume I, explained through concept images of a near-future workplace.");
}

type L = { ja: string; en: string };
type Plate = {
  id: string;
  src: string | null;
  width: number;
  height: number;
  concept: L;
  source: L;
  scene: L;
  marx: L;
  quote?: string;
  extension: L;
};

/** Each plate pairs one concept image with one concept of Capital, Volume I.
 *  Chapter numbers follow the English edition of Capital, Volume I (Penguin numbering).
 *  Quotations are from the 1887 Moore–Aveling translation (public domain). */
const plates: Plate[] = [
  {
    id: "machine",
    src: "/images/capital/capital-01.webp",
    width: 1672,
    height: 941,
    concept: { ja: "死んだ労働と生きた労働──機械が人間を使う", en: "Dead labour and living labour — the machine uses the worker" },
    source: { ja: "第15章「機械と大工業」第4節", en: "Chapter 15, “Machinery and Large-Scale Industry”, §4" },
    scene: {
      ja: "ロボットの生産ラインを見下ろす検証ブースで、人間に残されているのは「承認のみ」の判断権限と、残り17分の作業時間である。",
      en: "In a verification booth above a robotic line, the human is left with “approval only” authority and seventeen minutes of remaining work time.",
    },
    marx: {
      ja: "マルクスは、手工業では労働者が道具を使うが、工場では機械が労働者を使うと述べた。機械は過去の労働が対象化された「死んだ労働」であり、資本の形をとって「生きた労働」に向き合い、それを支配する。労働者は機械体系の意識ある付属物になる。",
      en: "Marx observes that in handicraft the worker uses a tool, while in the factory the machine uses the worker. The machine is past labour in objectified form — dead labour — and in the shape of capital it confronts and dominates living labour. The worker becomes a conscious appendage of the mechanical system.",
    },
    quote: "In handicrafts and manufacture, the workman makes use of a tool, in the factory, the machine makes use of him.",
    extension: {
      ja: "画像では、監督そのものが機械の側へ移り、人間は代替計画（98.7%）が完了するまでの「最終確認」としてだけ残されている。",
      en: "In the image even supervision has passed to the machine side; the human remains only as the “final confirmation” until the replacement plan (98.7%) completes.",
    },
  },
  {
    id: "intensity",
    src: "/images/capital/capital-02.webp",
    width: 1536,
    height: 1024,
    concept: { ja: "労働の強化と監督", en: "Intensification of labour and supervision" },
    source: { ja: "第13章「協業」、第15章第3節c「労働の強化」", en: "Chapter 13, “Co-operation”; Chapter 15, §3(c), “Intensification of Labour”" },
    scene: {
      ja: "電波望遠鏡の保守現場で、作業者の画面には作業速度1.37倍、認知負荷76%、権限レベル「確認のみ」、判断「標準／逸脱なし」が表示される。",
      en: "At a radio-telescope maintenance site the worker's screen shows work speed 1.37×, cognitive load 76%, authority level “verify only”, decision “standard / no deviation”.",
    },
    marx: {
      ja: "労働日の延長が法律で制限されると、資本は同じ時間内により多くの労働を詰め込む方向へ向かう（労働の強化）。また協業のもとでは、監督と指揮は資本の機能となり、労働者の相互の関連は資本家の計画として、その権威として現れる。",
      en: "Once the lengthening of the working day is limited by law, capital turns to packing more labour into the same time — the intensification of labour. Under co-operation, supervision and direction become functions of capital, and the connection among the workers appears to them as the plan and authority of the capitalist.",
    },
    extension: {
      ja: "画像では、強度（速度・負荷）は身体と神経接続から直接計測され、労働者の判断は「逸脱なし」の範囲に制限されている。",
      en: "In the image, intensity (speed, load) is measured directly from the body and the neural link, and the worker's judgement is confined to “no deviation”.",
    },
  },
  {
    id: "night",
    src: "/images/capital/capital-06.webp",
    width: 1672,
    height: 941,
    concept: { ja: "労働日、夜間労働と交代制", en: "The working day, night work and the relay system" },
    source: { ja: "第10章「労働日」第1節・第4節", en: "Chapter 10, “The Working-Day”, §1 and §4" },
    scene: {
      ja: "夜の工場で、ラインは止まらずに動き続け、作業者は増強装置を整備し、別の作業者はその横の台で横になっている。遠くに宿舎が並ぶ。",
      en: "At night the line keeps running; one worker services an augmentation rig while another lies on a bench beside it. Rows of housing stand in the distance.",
    },
    marx: {
      ja: "生産手段は休止している間も価値を失うため、資本は設備を昼夜連続で動かそうとし、労働者を交代で投入する（交代制）。労働日の長さは自然には決まらず、資本と労働者の間の闘争によって決まる。",
      en: "Because means of production lose value while idle, capital seeks to run them day and night and feeds workers to them in shifts — the relay system. The length of the working day is not fixed by nature but by struggle between capital and labour.",
    },
    quote: "Capital is dead labour, that, vampire-like, only lives by sucking living labour, and lives the more, the more labour it sucks.",
    extension: {
      ja: "画像では、休息そのものが機械の横で、稼働を止めない形で取られている。",
      en: "In the image, rest itself is taken beside the machine, in a form that never stops the run.",
    },
  },
  {
    id: "constant-variable",
    src: "/images/capital/capital-07.webp",
    width: 1536,
    height: 1024,
    concept: { ja: "不変資本と可変資本──身体に組み込まれた機械", en: "Constant and variable capital — machinery built into the body" },
    source: { ja: "第8章「不変資本と可変資本」、第15章第4節「工場」", en: "Chapter 8, “Constant Capital and Variable Capital”; Chapter 15, §4, “The Factory”" },
    scene: {
      ja: "整備区画で、作業者は椅子に横たわったまま義肢を調整される。画面には「装置所有者：施設」「保守費用（累積）¥3,480,000」「稼働許可（作業：12h）」「休息時間（割当）03:20–05:20」と表示される。",
      en: "In a maintenance hall, workers lie in chairs while their prostheses are adjusted. The screen reads “device owner: facility”, “maintenance (cumulative) ¥3,480,000”, “operating permit (work: 12 h)”, “rest (allotted) 03:20–05:20”.",
    },
    marx: {
      ja: "機械や原料のように、自らの価値を生産物に移すだけで価値量を変えない資本部分が不変資本であり、労働力に投じられ、自らの価値以上の価値（剰余価値）を生む部分が可変資本である。剰余価値を生むのは労働力だけである。",
      en: "The part of capital laid out in machinery and materials only transfers its value to the product without changing its magnitude: constant capital. The part laid out in labour-power produces more value than it costs — surplus value: variable capital. Only labour-power creates surplus value.",
    },
    extension: {
      ja: "画像では、不変資本（施設所有の義肢）と可変資本（労働力）が一つの身体のなかで結合し、その保守費用が労働者の側に計上されている。",
      en: "In the image, constant capital (the facility-owned prosthesis) and variable capital (labour-power) are joined in one body, and the cost of maintaining it is booked to the worker.",
    },
  },
  {
    id: "reproduction",
    src: "/images/capital/capital-03.webp",
    width: 1536,
    height: 1024,
    concept: { ja: "労働力の価値と再生産", en: "The value and the reproduction of labour-power" },
    source: { ja: "第6章「労働力の売買」、第23章「単純再生産」", en: "Chapter 6, “The Sale and Purchase of Labour-Power”; Chapter 23, “Simple Reproduction”" },
    scene: {
      ja: "工場の食堂で、作業者たちは同じトレーの食事を黙って取る。窓の外にはプラントがある。",
      en: "In the plant canteen, workers eat the same tray meal in silence. The plant stands outside the window.",
    },
    marx: {
      ja: "労働力の価値は、労働者を労働者として維持し、次の日も同じ条件で働けるようにするための生活手段の価値で決まる。労働者の個人的消費は、工場の外で行われても、資本の生産と再生産の一契機である。",
      en: "The value of labour-power is determined by the value of the means of subsistence needed to maintain the worker as a worker and to let them work again the next day under the same conditions. The worker's individual consumption, even outside the workshop, is a moment of the production and reproduction of capital.",
    },
    quote: "The individual consumption of the labourer … forms therefore a factor of the production and reproduction of capital.",
    extension: {
      ja: "画像では、食事が「作業負荷に応じた配給」として、生産設備の一部のように管理されている。",
      en: "In the image, meals are managed as “rations adjusted to workload”, like part of the plant.",
    },
  },
  {
    id: "double-freedom",
    src: "/images/capital/capital-04.webp",
    width: 1672,
    height: 941,
    concept: { ja: "二重の意味で自由な労働者", en: "The worker “free in the double sense”" },
    source: { ja: "第6章「労働力の売買」、第26章「いわゆる本源的蓄積の秘密」", en: "Chapter 6; Chapter 26, “The Secret of Primitive Accumulation”" },
    scene: {
      ja: "居住区C-4には、診療所、増強装置の保管庫（「リース装置・会社所有」）、食料配給所、移動許可ゲートが並ぶ。掲示には増強装置の月額保守費の合計1,930 USDと、「支払いは住居・食料・移動許可の条件である」と記されている。",
      en: "Residential Block C-4 houses a clinic, augmentation storage (“leased equipment — company property”), food distribution and a movement-permission gate. A sign lists augmentation maintenance fees totalling 1,930 USD a month and states that “payment is a condition for housing, food supply, and access permission”.",
    },
    marx: {
      ja: "資本主義の前提は、労働者が二重の意味で自由であることである。第一に、人格として自分の労働力を商品として売ることができ、第二に、労働力以外に売るものを持たず、生産手段から切り離されている。この分離は歴史的な過程（本源的蓄積）によって作られた。",
      en: "Capitalism presupposes a worker free in a double sense: free as a person to sell their labour-power as a commodity, and free of — separated from — any means of production, with nothing else to sell. This separation was produced historically (primitive accumulation).",
    },
    quote: "free in the double sense …",
    extension: {
      ja: "画像では、働くための身体能力そのもの（義肢・神経接続）までが会社の所有物となり、住居・食料・移動が保守費の支払いに結びつけられている。",
      en: "In the image, even the bodily capacity to work (prostheses, neural links) is company property, and housing, food and movement are tied to paying for its maintenance.",
    },
  },
  {
    id: "wage-form",
    src: "/images/capital/capital-05.webp",
    width: 1672,
    height: 941,
    concept: { ja: "賃金形態──すべての労働が支払われたように見える", en: "The wage form — all labour appears as paid labour" },
    source: { ja: "第19章「労働力の価値または価格の労賃への転化」", en: "Chapter 19, “The Transformation of the Value (and Respectively the Price) of Labour-Power into Wages”" },
    scene: {
      ja: "工場区間へ向かう改札で、作業者の背中の端末には「保守費用残高 −48,300 Cr」「月額利用料 72,000 Cr」「次回保守期限 14日」が表示され、頭上の掲示は「労働稼働許可：有効」「移動権限：工場区間のみ」と示す。",
      en: "At the gate to the plant, the units on the workers' backs show “maintenance balance −48,300 Cr”, “monthly fee 72,000 Cr”, “next maintenance due in 14 days”; the board overhead reads “work permit: valid”, “movement: factory zone only”.",
    },
    marx: {
      ja: "賃金は「労働の価格」として現れるため、労働日のうち労働者が自分の労働力の価値を再生産する部分（必要労働）と、資本のための部分（剰余労働）との区別が見えなくなる。支払われていない労働も含めて、すべての労働が支払われた労働のように見える。",
      en: "Because the wage appears as the “price of labour”, the division of the working day into the part in which the worker reproduces the value of their labour-power (necessary labour) and the part worked for capital (surplus labour) disappears from view. All labour, the unpaid included, appears as paid labour.",
    },
    quote: "The wage-form thus extinguishes every trace of the division of the working-day into necessary labour and surplus-labour, into paid and unpaid labour.",
    extension: {
      ja: "画像では、賃金は手元に届く前に保守費として差し引かれ、労働者は負債の残高として表示される。",
      en: "In the image, the wage is deducted as maintenance before it reaches the worker, who is displayed as a debt balance.",
    },
  },
  {
    id: "sleep",
    src: null,
    width: 1672,
    height: 941,
    concept: { ja: "睡眠の再生産──労働者の消費は資本の再生産である", en: "Reproduction in sleep — the worker's consumption reproduces capital" },
    source: { ja: "第23章「単純再生産」", en: "Chapter 23, “Simple Reproduction”" },
    scene: {
      ja: "画像準備中：工場の寝台区画と「Workforce Reproduction System」の画面（睡眠周期・義肢の較正・生体回復・保守費の控除、賃金口座の残高）。",
      en: "Image in preparation: the plant's sleep ward and the “Workforce Reproduction System” screen (sleep cycle, prosthetic calibration, biometric recovery, maintenance fee deducted, wage account balance).",
    },
    marx: {
      ja: "労働者が食べ、眠り、回復することは、本人のための行為であると同時に、資本にとって必要な労働力を翌日も確保する過程である。マルクスはこれを機械の清掃や注油になぞらえた。",
      en: "That the worker eats, sleeps and recovers is an act for themselves and at the same time the process that secures the labour-power capital needs for the next day. Marx compares it to the cleaning and oiling of machinery.",
    },
    extension: {
      ja: "画像では、睡眠そのものが生産設備の一工程として稼働状況を表示され、回復費用が賃金口座から差し引かれる。",
      en: "In the images, sleep is shown as one process of the plant, with a running status, and the cost of recovery is deducted from the wage account.",
    },
  },
];

const related = ["zenodo-24437719", "zenodo-23471742", "zenodo-24672400", "zenodo-24709462", "zenodo-22544462", "zenodo-22718341", "zenodo-21555332", "zenodo-22070318"];

export default async function CapitalPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const t = (x: L) => (ja ? x.ja : x.en);
  const recs = new Map((publications as { records: { id: string; title: string; publicationDate: string | null }[] }).records.map((r) => [r.id, r]));
  return (
    <>
      <PageHeader
        eyebrow={ja ? "理論" : "Theory"}
        title={ja ? "資本論" : "Capital"}
        lead={ja
          ? "マルクス『資本論』第1巻の基本概念を、近未来の労働現場を描いたコンセプト画像とあわせて説明する。各図では、画像に描かれた場面、対応する『資本論』の概念、そして画像がその概念をどこまで押し広げているかを区別して示す。"
          : "The basic concepts of Marx's Capital, Volume I, explained alongside concept images of a near-future workplace. Each plate separates what the image shows, the concept of Capital it illustrates, and how far the image extends that concept."}
      />
      <Section title={ja ? "図の読み方" : "How to read the plates"}>
        <ul className="list-dash max-w-[72ch] text-sm">
          <li>{ja ? "画像はすべてコンセプト画像であり、実在の施設・人物・装置の写真や記録ではない。画面上の数値・料金・識別番号は架空である。" : "All images are concept images, not photographs or records of real facilities, people or devices. Figures, fees and identifiers on the screens are fictional."}</li>
          <li>{ja ? "「資本論」の欄は第1巻の内容の要約であり、章番号は英語版（Penguin版）の番号に従う。英文の引用は1887年のムーア＝エイヴリング訳による。" : "The “Capital” column summarises Volume I; chapter numbers follow the English (Penguin) edition. English quotations are from the 1887 Moore–Aveling translation."}</li>
          <li>{ja ? "「画像が示す延長」の欄は、マルクス自身の主張ではなく、画像の場面がその概念をどう押し広げているかの説明である。" : "The “Extension” column is not Marx's claim; it describes how the scene pushes the concept further."}</li>
        </ul>
      </Section>
      {plates.map((p, i) => (
        <Section key={p.id} id={p.id} title={`${String(i + 1).padStart(2, "0")} | ${t(p.concept)}`}>
          <figure className="panel p-3 md:p-4">
            <p className="mb-3"><Tag tone="brown">{ja ? "コンセプト画像──実在の施設・人物の写真ではない" : "Concept image — not a photograph of real facilities or people"}</Tag></p>
            {p.src ? (
              <Image src={p.src} alt={t(p.scene)} width={p.width} height={p.height} sizes="(min-width: 1200px) 1136px, 100vw" className="h-auto w-full" />
            ) : (
              <div className="flex aspect-[16/9] w-full items-center justify-center border border-dashed border-border text-sm text-muted">{ja ? "画像準備中" : "Image in preparation"}</div>
            )}
            <figcaption className="mt-3 text-sm text-muted">{t(p.scene)}</figcaption>
          </figure>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <p className="eyebrow mb-2">{ja ? "資本論" : "Capital"} · <span className="mono text-xs">{t(p.source)}</span></p>
              <p className="text-sm">{t(p.marx)}</p>
              {p.quote && <blockquote lang="en" className="mt-3 border-l border-border pl-3 text-sm italic text-muted">“{p.quote}”</blockquote>}
            </div>
            <div>
              <p className="eyebrow mb-2">{ja ? "画像が示す延長" : "Extension"}</p>
              <p className="text-sm">{t(p.extension)}</p>
            </div>
          </div>
        </Section>
      ))}
      <Section title={ja ? "関連するP/Aの著作" : "Related P/A works"}>
        <ul className="list-dash text-sm">
          {related.map((id) => {
            const r = recs.get(id);
            return r ? <li key={id}><Link href={`${localePrefix(locale)}/publications/${id}`}>{r.title}</Link> <span className="mono text-xs text-muted">{r.publicationDate ?? ""}</span></li> : null;
          })}
        </ul>
      </Section>
    </>
  );
}
