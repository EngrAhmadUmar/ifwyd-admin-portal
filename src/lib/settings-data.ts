export type SettingsState = {
  brand: {
    orgName: string;
    tagline: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
  };
  social: {
    facebook: string;
    instagram: string;
    twitter: string;
    linkedin: string;
  };
  application: {
    acceptVolunteerApplications: boolean;
    acceptRegistrations: boolean;
    maintenanceMode: boolean;
    newsletterSignup: boolean;
  };
};

export function getDefaultSettings(): SettingsState {
  return {
    // Same as the backend defaults: the details the website already publishes.
    brand: {
      orgName: "Ikra Foundation for Women & Youth Development",
      tagline: "Empowering women, youth and the vulnerable in Bauchi through education, advocacy and community action.",
      contactEmail: "ifwyd.ng@gmail.com",
      contactPhone: "+234 902 556 6038",
      address: "Yakubu Bauchi Quarters, after Dorawan Dalai, Bauchi, Nigeria",
    },
    social: {
      // Empty until real profile URLs are entered — the website footer hides empty ones.
      facebook: "",
      instagram: "",
      twitter: "",
      linkedin: "",
    },
    application: {
      acceptVolunteerApplications: true,
      acceptRegistrations: true,
      maintenanceMode: false,
      newsletterSignup: true,
    },
  };
}
