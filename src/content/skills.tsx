import type React from "react";
import { FaDatabase, FaJava } from "react-icons/fa";
import {
  PiBinaryFill,
  PiCpuFill,
  PiFlaskFill,
  PiGaugeFill,
  PiTimerFill,
  PiTreeStructureFill,
} from "react-icons/pi";
import {
  SiAmazonwebservices,
  SiC,
  SiCmake,
  SiCplusplus,
  SiDocker,
  SiGithubactions,
  SiGo,
  SiLinux,
  SiPostgresql,
  SiPython,
  SiQt,
  SiRabbitmq,
  SiRedis,
  SiSpringboot,
} from "react-icons/si";

/**
 * How well Randy knows a skill. Starters are shipped-in-production strong and
 * get bigger, heavier blocks; rotation skills are real but secondary.
 */
export type SkillTier = "starting" | "rotation";

export interface Skill {
  name: string;
  tier: SkillTier;
  /** The one skill above all others; gets the largest block and a MAIN tag. */
  isMain?: boolean;
  /** Sized 40px; CSS may resize the svg. */
  icon: React.ReactNode;
}

/** Every skill, keyed by id. Mirrors the resume's Technical Skills section. */
export const SKILLS: Readonly<Record<string, Skill>> = {
  cpp: {
    name: "C++17/20/23",
    tier: "starting",
    isMain: true,
    icon: <SiCplusplus size={40} color="#00599C" />,
  },
  python: {
    name: "Python",
    tier: "starting",
    icon: <SiPython size={40} color="#3776AB" />,
  },
  go: {
    name: "Go",
    tier: "starting",
    icon: <SiGo size={40} color="#00ADD8" />,
  },
  java: {
    name: "Java",
    tier: "starting",
    icon: <FaJava size={40} color="#ED8B00" />,
  },
  c: { name: "C", tier: "rotation", icon: <SiC size={40} color="#A8B9CC" /> },
  sql: { name: "SQL", tier: "rotation", icon: <FaDatabase size={40} color="#F29111" /> },

  multithreading: {
    name: "Multithreading",
    tier: "starting",
    icon: <PiCpuFill size={40} color="#FF5C8A" />,
  },
  tcpudp: {
    name: "TCP/UDP",
    tier: "starting",
    icon: <PiTreeStructureFill size={40} color="#2EC4B6" />,
  },
  linux: {
    name: "Linux",
    tier: "starting",
    icon: <SiLinux size={40} color="#FCC624" />,
  },
  realtime: {
    name: "Real-Time Systems",
    tier: "starting",
    icon: <PiTimerFill size={40} color="#E8505B" />,
  },
  bits: { name: "Bit Manipulation", tier: "rotation", icon: <PiBinaryFill size={40} color="#7BD88F" /> },
  profiling: { name: "Profiling", tier: "rotation", icon: <PiGaugeFill size={40} color="#FFB000" /> },

  cmake: {
    name: "CMake",
    tier: "starting",
    icon: <SiCmake size={40} color="#5E9BE0" />,
  },
  googletest: {
    name: "GoogleTest",
    tier: "starting",
    icon: <PiFlaskFill size={40} color="#4285F4" />,
  },
  docker: { name: "Docker", tier: "starting", icon: <SiDocker size={40} color="#2496ED" /> },
  githubactions: {
    name: "GitHub Actions",
    tier: "rotation",
    icon: <SiGithubactions size={40} color="#2088FF" />,
  },
  aws: { name: "AWS", tier: "rotation", icon: <SiAmazonwebservices size={40} color="#FF9900" /> },

  qt: {
    name: "Qt (PySide6)",
    tier: "starting",
    icon: <SiQt size={40} color="#41CD52" />,
  },
  springboot: {
    name: "Spring Boot",
    tier: "starting",
    icon: <SiSpringboot size={40} color="#6DB33F" />,
  },
  postgresql: {
    name: "PostgreSQL",
    tier: "starting",
    icon: <SiPostgresql size={40} color="#4169E1" />,
  },
  redis: { name: "Redis", tier: "rotation", icon: <SiRedis size={40} color="#FF4438" /> },
  rabbitmq: { name: "RabbitMQ", tier: "rotation", icon: <SiRabbitmq size={40} color="#FF6600" /> },
};

export interface SkillGroup {
  /** Mobile anchor id; matches the desktop world's section id. */
  id: "languages" | "systems" | "tools" | "frameworks";
  title: string;
  /** Strongest first: starters in order, then rotation. */
  skills: readonly string[];
}

/** Every skill, grouped as the desktop skill columns and the phone page show them. */
export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    id: "languages",
    title: "LANGUAGES",
    skills: ["cpp", "python", "go", "java", "c", "sql"],
  },
  {
    id: "systems",
    title: "SYSTEMS",
    skills: ["multithreading", "tcpudp", "linux", "realtime", "bits", "profiling"],
  },
  {
    id: "tools",
    title: "TOOLS & TESTING",
    skills: ["cmake", "googletest", "docker", "githubactions", "aws"],
  },
  {
    id: "frameworks",
    title: "FRAMEWORKS & DATA",
    skills: ["qt", "springboot", "postgresql", "redis", "rabbitmq"],
  },
];

const getSkillsByTier = (skills: readonly string[], tier: SkillTier): string[] =>
  skills.filter((id) => SKILLS[id]?.tier === tier);

/** A group's skills split into its starters and its rotation, each in display order. */
export const getSkillRoster = (
  skills: readonly string[],
): { starting: string[]; rotation: string[] } => ({
  starting: getSkillsByTier(skills, "starting"),
  rotation: getSkillsByTier(skills, "rotation"),
});

/** Block size class: the main skill is largest, starters are big, rotation is standard. */
export type SkillBlockSize = "main" | "starting" | "rotation";

export const getSkillBlockSize = (id: string): SkillBlockSize => {
  const skill = SKILLS[id];
  if (skill?.isMain) return "main";
  return skill?.tier ?? "rotation";
};
