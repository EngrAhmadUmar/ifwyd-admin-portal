export type ContentSection = {
  id: string;
  page: string;
  label: string;
  description: string;
  body: string;
};

/**
 * Dev-only demo copy of the backend's content catalog (ifwyd-api
 * app/dao/content_dao.py). Each section maps to one block on the website,
 * which shows it as plain paragraphs.
 */
export function getDefaultContentSections(): ContentSection[] {
  return [
    {
      id: "home-hero-intro",
      page: "Home",
      label: "Hero introduction",
      description: "The paragraph under the big headline at the top of the homepage.",
      body: "<p>IFWYD protects the rights of women, youth and children, and opens doors to education, skills and leadership for them, their families and their communities.</p>",
    },
    {
      id: "about-who-we-are",
      page: "About",
      label: "Who we are",
      description: "The text beside the classroom photo at the top of the About page. Each paragraph stays a separate paragraph.",
      body: "<p>Women and youth are not a minority. They are the core of our society, yet they remain the most underserved. IFWYD Nigeria exists to change that, building vibrant communities where the rights of every member are respected and protected.</p><p>We work in line with SDGs 5 and 10, targeting gender equality and reduced inequalities through sustained, community-led programmes across Bauchi State.</p>",
    },
    {
      id: "about-mission-statement",
      page: "About",
      label: "Mission statement",
      description: "The text on the “Our Mission” card on the About page.",
      body: "<p>To protect the rights of women, youth and children and equip them through education, skills and advocacy to lead change in their communities.</p>",
    },
    {
      id: "about-vision-statement",
      page: "About",
      label: "Vision statement",
      description: "The text on the “Our Vision” card on the About page.",
      body: "<p>A Nigeria where every woman and young person lives free from violence, with equal access to opportunity.</p>",
    },
  ];
}
