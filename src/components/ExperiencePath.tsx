import React from "react";
import {
  EXPERIENCE_PATH,
  type ExperiencePathItem,
} from "../content/experience";
import { EXPERIENCE_SECTION_IDS } from "../typesConstants";
import ExperienceStop from "./experience/ExperienceStop";

interface ExperiencePathProps {
  items?: readonly ExperiencePathItem[];
}

/**
 * Renders the experience journey as a vertical route on mobile.
 */
const ExperiencePath: React.FC<ExperiencePathProps> = ({
  items = EXPERIENCE_PATH,
}) => (
  <ol className="experience-mobile-route">
    {items.map((item, index) => (
      <li
        key={`${item.organization}-${item.role}`}
        id={index === 0 ? undefined : EXPERIENCE_SECTION_IDS[index]}
      >
        <ExperienceStop
          item={item}
          level={index + 1}
          levelCount={items.length}
          isOnMobilePage
        />
      </li>
    ))}
  </ol>
);

export default ExperiencePath;
