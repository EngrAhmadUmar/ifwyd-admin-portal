/** One figure in a fixed slot on the website. An empty `value` hides the slot. */
export type ImpactStat = {
  id: string;
  section: string;
  sectionLabel: string;
  position: number;
  /** Outcomes only: the focus area heading. */
  title: string;
  value: string;
  label: string;
};

/** Dev-only copy of the backend catalog (ifwyd-api app/dao/impact_dao.py). */
export function getDefaultImpactStats(): ImpactStat[] {
  const home = "Homepage — impact band";
  const impact = "Our Impact page — header";
  const outcome = "Our Impact page — outcomes";
  return [
    { id: "home-1", section: "home", sectionLabel: home, position: 1, title: "", value: "10K+", label: "women and children supported through our programmes" },
    { id: "home-2", section: "home", sectionLabel: home, position: 2, title: "", value: "2006", label: "working from the ground up in Bauchi State since July 2006" },
    { id: "home-3", section: "home", sectionLabel: home, position: 3, title: "", value: "45+", label: "communities reached across Bauchi State and beyond" },
    { id: "home-4", section: "home", sectionLabel: home, position: 4, title: "", value: "3,500+", label: "young people trained in practical, income-earning skills" },
    { id: "impact-1", section: "impact", sectionLabel: impact, position: 1, title: "", value: "10K+", label: "women and children supported" },
    { id: "impact-2", section: "impact", sectionLabel: impact, position: 2, title: "", value: "20", label: "years in Bauchi State" },
    { id: "impact-3", section: "impact", sectionLabel: impact, position: 3, title: "", value: "45+", label: "communities reached" },
    { id: "impact-4", section: "impact", sectionLabel: impact, position: 4, title: "", value: "3,500+", label: "young people trained in skills" },
    { id: "outcome-1", section: "outcome", sectionLabel: outcome, position: 1, title: "Education", value: "2,800+", label: "learners completed Learning Hub courses and training" },
    { id: "outcome-2", section: "outcome", sectionLabel: outcome, position: 2, title: "Women Empowerment", value: "1,200+", label: "women started or grew a small business" },
    { id: "outcome-3", section: "outcome", sectionLabel: outcome, position: 3, title: "Youth Development", value: "1,800+", label: "young people gained a vocational skill" },
    { id: "outcome-4", section: "outcome", sectionLabel: outcome, position: 4, title: "Child Protection", value: "25,000+", label: "people reached through GBV and VAPP advocacy" },
    { id: "about-1", section: "about", sectionLabel: "About page — photo card", position: 1, title: "", value: "20", label: "years working from the ground up in Bauchi State" },
  ];
}
