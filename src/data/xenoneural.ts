/**
 * Xenoneural research: where it stands (author's directive, 5 December 2026).
 *
 * Xenoneural research is the implementation and test of Operational-Shape Realism, Operational Nihilism,
 * Alien Sensor Realism and Xenoscience in neurobiophysics, spiking neural networks, neuromorphic engineering
 * and heterogeneous substrates — not a new standalone system.
 *
 * Every line below is taken from the cited paper's own abstract (PhilArchive, checked 2026-12-05) or from an
 * experiment record on this site. Nothing that has not been carried out is listed as done.
 */
export type XenoneuralState = "done" | "partly" | "not-done";

export type XenoneuralItem = {
  kind: { en: string; ja: string };
  state: XenoneuralState;
  text: { en: string; ja: string };
  /** Catalog record ids (publications) the statement is taken from. */
  sources: string[];
};

export const xenoneuralStateLabel: Record<XenoneuralState, { en: string; ja: string }> = {
  done: { en: "Carried out", ja: "実施済み" },
  partly: { en: "Specified, not built", ja: "設計・提案のみ（未製作）" },
  "not-done": { en: "Not yet carried out", ja: "未実施" },
};

export const xenoneuralStatus: XenoneuralItem[] = [
  {
    kind: { en: "Theoretical propositions", ja: "理論的命題" },
    state: "done",
    text: {
      en: "The framework under test — Operational-Shape Realism, Operational Nihilism, Alien Sensor Realism and Xenoscience — is published. Xenoneural Engineering translates it into experimentally addressable problems about the formation, retention, transformation, expiration and reconstruction of neural operational shapes.",
      ja: "検証対象となる枠組み（作動形状実在論・作動的ニヒリズム・異星センサー実在論・ゼノサイエンス）は公開済み。Xenoneural Engineering はそれを、神経の作動形状の形成・保持・変容・消滅・再構成に関する実験可能な問題へと翻訳する。",
    },
    sources: ["pp-FUJXES"],
  },
  {
    kind: { en: "Executed computational experiments", ja: "実行済みの計算実験" },
    state: "done",
    text: {
      en: "Six computational studies: recurrent spiking networks, membrane conductance subtraction, synaptic coupling, adaptive closed-loop bodily control, heterogeneous sensory discrimination, and reconstruction of circuit topology. Two further nonlinear control studies (torque-limited pendulum, integrated with SciPy) in Transcendental Clues IV.",
      ja: "6件の計算研究（再帰型スパイキングネットワーク、膜コンダクタンスの減算、シナプス結合、適応的閉ループ身体制御、異種感覚弁別、回路トポロジーの再構成）。加えて Transcendental Clues IV で非線形制御研究2件（トルク制限付き振り子、SciPyで積分）。",
    },
    sources: ["pp-FUJXES", "pp-FUJTCI-3"],
  },
  {
    kind: { en: "Simulation results", ja: "シミュレーション結果" },
    state: "done",
    text: {
      en: "Under the specified conditions, simpler non-spiking architectures, continuous-valued systems and conventional control outperform the neural models. This challenges the presumed necessity of particular neural configurations without establishing their universal dispensability. In Transcendental Clues IV, no novel control mechanism or general performance superiority is shown.",
      ja: "指定条件のもとでは、より単純な非スパイキング構造・連続値システム・従来型制御が神経モデルを上回った。特定の神経構成の必要性に疑問を投げかけるが、その普遍的な不要性を示すものではない。Transcendental Clues IV でも、新しい制御機構や一般的な性能優位は示されていない。",
    },
    sources: ["pp-FUJXES", "pp-FUJTCI-3"],
  },
  {
    kind: { en: "Implemented software", ja: "実装済みソフトウェア" },
    state: "partly",
    text: {
      en: "The simulators and runtimes listed under Experiments (Xeno Ziran Runtime, Ziran Xeno Simulator) are public. Code for the Xenoneural Engineering studies is not linked here, because no public release of it has been verified.",
      ja: "「実験」に掲載のシミュレーター・ランタイム（Xeno Ziran Runtime、Ziran Xeno Simulator）は公開済み。Xenoneural Engineering の研究コードは、公開を確認できていないためリンクしていない。",
    },
    sources: [],
  },
  {
    kind: { en: "Hardware design", ja: "ハードウェア設計" },
    state: "partly",
    text: {
      en: "Engineering designs and fifteen exploratory candidates for unconventional intelligent operations are specified on paper, building on fourteen earlier heterogeneous embodiment architectures. The Xenoneural Foundry is proposed as an experimental platform. Nothing has been fabricated.",
      ja: "既存の14の異種身体化アーキテクチャを基に、工学設計と非従来型の知的作動の探索候補15件を文書上で特定。実験基盤として Xenoneural Foundry を提案。製作されたものはない。",
    },
    sources: ["pp-FUJXES"],
  },
  {
    kind: { en: "Future physical experiments", ja: "今後の物理実験" },
    state: "not-done",
    text: {
      en: "Biological validation, physical fabrication, human, neural or hardware experiments, and the discovery of previously unknown forms of intelligence have not been carried out or established.",
      ja: "生物学的検証、物理的製作、人・神経・ハードウェアを用いた実験、未知の知性形態の発見は、いずれも未実施・未確立。",
    },
    sources: ["pp-FUJXES", "pp-FUJTCI-3"],
  },
  {
    kind: { en: "Collaboration and product plans", ja: "共同研究・製品化の計画" },
    state: "not-done",
    text: {
      en: "Collaborative research protocols are proposed in Xenoneural Engineering. No collaboration, product or manufacturing arrangement is in place.",
      ja: "Xenoneural Engineering で共同研究プロトコルを提案している。共同研究・製品・製造の取り決めは存在しない。",
    },
    sources: ["pp-FUJXES"],
  },
];
