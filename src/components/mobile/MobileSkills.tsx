import { getSkillBlockSize, SKILL_GROUPS } from "../../content/skills";
import { SkillBlockFace, SkillRoster } from "../SkillRoster";

/**
 * The desktop skill columns, stacked: each group's pixel title and roster,
 * then its icon blocks, sized by tier. Every block is a collider, and knocks
 * sideways when the ball hits it.
 */
const MobileSkills: React.FC = () => (
  <section id="skills" className="mobile-skills">
    {SKILL_GROUPS.map((group) => (
      <div key={group.id} id={group.id} className="mobile-skill-group">
        <h2 className="skill-column-title">{group.title}</h2>
        <SkillRoster title={group.title} skills={group.skills} />
        <div className="mobile-skill-blocks" aria-hidden="true">
          {group.skills.map((skill) => (
            <span
              key={skill}
              className="skill-physics-block mobile-skill-block"
              data-size={getSkillBlockSize(skill)}
              data-collider-id={`Skill-${skill}`}
            >
              <SkillBlockFace id={skill} />
            </span>
          ))}
        </div>
      </div>
    ))}
  </section>
);

export default MobileSkills;
