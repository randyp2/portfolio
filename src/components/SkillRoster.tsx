import React from "react";
import { getSkillBlockSize, getSkillRoster, SKILLS } from "../content/skills";

interface SkillRosterProps {
  title: string;
  skills: readonly string[];
}

/**
 * A skill group as a basketball roster: starters with where each was used,
 * then the rotation. Shared by the desktop columns and the phone page.
 */
export const SkillRoster: React.FC<SkillRosterProps> = ({ title, skills }) => {
  const { starting, rotation } = getSkillRoster(skills);

  return (
    <div className="skill-roster" aria-label={`${title} skills`}>
      <div className="skill-roster-row" data-tier="starting">
        <span className="skill-roster-label">Starting</span>
        <ul>
          {starting.map((id) => {
            const skill = SKILLS[id];
            return (
              <li key={id}>
                <span className="skill-roster-name">
                  {skill.name}
                  {skill.isMain && <span className="skill-main-tag">Main</span>}
                </span>
                {skill.usedIn && <span className="skill-roster-used">{skill.usedIn}</span>}
              </li>
            );
          })}
        </ul>
      </div>
      {rotation.length > 0 && (
        <div className="skill-roster-row" data-tier="rotation">
          <span className="skill-roster-label">Rotation</span>
          <ul>
            {rotation.map((id) => (
              <li key={id}>
                <span className="skill-roster-name">{SKILLS[id].name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/** What sits inside a skill block: its icon, plus a MAIN tag on the main skill. */
export const SkillBlockFace: React.FC<{ id: string }> = ({ id }) => (
  <>
    <span className="skill-physics-block-icon">{SKILLS[id]?.icon ?? id}</span>
    {getSkillBlockSize(id) === "main" && (
      <span className="skill-main-tag skill-block-tag">Main</span>
    )}
  </>
);
