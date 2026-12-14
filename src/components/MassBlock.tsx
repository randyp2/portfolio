import React from "react";
import type { PhysicsEntity } from "../physics/SimplePhysics";
import { getSkillBlockSize, SKILLS } from "../content/skills";
import { SkillBlockFace } from "./SkillRoster";

interface MassBlockProps {
  entity: PhysicsEntity;
  blockRef: (el: HTMLDivElement | null) => void;
}

const MassBlock: React.FC<MassBlockProps> = ({ entity, blockRef }) => {
  const skillId = entity.label ?? "";

  return (
    <div
      ref={blockRef}
      className="skill-physics-block absolute flex items-center justify-center select-none"
      data-size={getSkillBlockSize(skillId)}
      style={{
        width: `${entity.width}px`,
        height: `${entity.height}px`,
        willChange: "transform",
      }}
    >
      <SkillBlockFace id={skillId} />
      {/* Hover-only: icons like a gauge or a chip need their name */}
      <span className="skill-block-label" aria-hidden="true">
        {"// "}
        {SKILLS[skillId]?.name ?? skillId}
      </span>
    </div>
  );
};

export default MassBlock;
