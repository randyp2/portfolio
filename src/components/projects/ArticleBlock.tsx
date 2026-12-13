import React from "react";
import type { PostBlock } from "../../content/projectPosts";

interface ArticleBlockProps {
  block: PostBlock;
}

const assertNever = (block: never): never => {
  throw new Error(`Unhandled post block: ${JSON.stringify(block)}`);
};

/** Renders one block of a project post. Drafts only appear in development. */
const ArticleBlock: React.FC<ArticleBlockProps> = ({ block }) => {
  switch (block.type) {
    case "heading":
      return (
        <h3 className="article-heading" data-article-collider>
          {block.text}
        </h3>
      );

    case "paragraph":
      return <p className="article-paragraph">{block.text}</p>;

    case "list":
      return (
        <ul className="article-list">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );

    case "image":
      return (
        <figure className="article-figure" data-article-collider>
          <img src={block.src} alt={block.alt} loading="lazy" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );

    case "video":
      return (
        <figure className="article-figure" data-article-collider>
          <video src={block.src} muted loop playsInline autoPlay preload="metadata" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );

    case "code":
      return (
        <figure className="article-figure article-code" data-article-collider>
          <pre>
            <code data-language={block.language}>{block.code}</code>
          </pre>
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );

    case "quote":
      return (
        <blockquote className="article-quote" data-article-collider>
          <p>{block.text}</p>
          {block.attribution && <cite>{block.attribution}</cite>}
        </blockquote>
      );

    case "draft":
      return import.meta.env.DEV ? (
        <p className="article-draft">
          <span>Draft</span>
          {block.prompt}
        </p>
      ) : null;

    default:
      return assertNever(block);
  }
};

export default ArticleBlock;
