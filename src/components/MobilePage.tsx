import MobileIntro from "./mobile/MobileIntro";
import MobileAbout from "./mobile/MobileAbout";
import MobileExperience from "./mobile/MobileExperience";
import MobileProjects from "./mobile/MobileProjects";
import MobileSkills from "./mobile/MobileSkills";
import MobileContact from "./mobile/MobileContact";
import MobileThanks from "./mobile/MobileThanks";
import MobileBall from "./mobile/MobileBall";
import MobileDock from "./mobile/MobileDock";
import "./mobile/mobile.css";

const MobilePage: React.FC = () => {
  return (
    <div className="mobile-page relative">
      <MobileIntro />
      <MobileAbout />
      <MobileExperience />
      <MobileProjects />
      <MobileSkills />
      <MobileContact />
      <MobileThanks />
      <MobileDock />
      <MobileBall />
    </div>
  );
};

export default MobilePage;
