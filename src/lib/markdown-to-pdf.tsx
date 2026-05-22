import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import { marked, type Tokens } from "marked";

// ─── Styles ─────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 50,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 11,
    lineHeight: 1.5,
    color: "#222222",
  },
  h1: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    marginTop: 18,
    marginBottom: 10,
    color: "#111111",
  },
  h2: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    marginTop: 14,
    marginBottom: 8,
    color: "#111111",
  },
  h3: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginTop: 10,
    marginBottom: 6,
    color: "#111111",
  },
  h4: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginTop: 8,
    marginBottom: 4,
    color: "#111111",
  },
  paragraph: {
    marginBottom: 8,
  },
  listItem: {
    flexDirection: "row",
    marginBottom: 4,
    marginLeft: 12,
  },
  bullet: {
    width: 14,
  },
  listContent: {
    flex: 1,
  },
  code: {
    fontFamily: "Courier",
    fontSize: 10,
    backgroundColor: "#f4f4f4",
    padding: 8,
    marginVertical: 6,
    borderRadius: 3,
  },
  inlineCode: {
    fontFamily: "Courier",
    fontSize: 10,
    backgroundColor: "#f4f4f4",
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: "#cccccc",
    paddingLeft: 10,
    marginVertical: 6,
    color: "#555555",
    fontStyle: "italic",
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: "#cccccc",
    marginVertical: 10,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#dddddd",
  },
  tableCell: {
    flex: 1,
    padding: 4,
    fontSize: 10,
  },
  tableHeader: {
    fontFamily: "Helvetica-Bold",
    backgroundColor: "#f4f4f4",
  },
  strong: {
    fontFamily: "Helvetica-Bold",
  },
  em: {
    fontStyle: "italic",
  },
});

// ─── Inline token renderer ──────────────────────────────────

type InlineToken = Tokens.Generic & {
  type: string;
  text?: string;
  tokens?: InlineToken[];
};

function renderInline(tokens: InlineToken[] | undefined, keyPrefix = ""): React.ReactNode {
  if (!tokens) return null;
  return tokens.map((t, i) => {
    const k = `${keyPrefix}-${i}`;
    switch (t.type) {
      case "strong":
        return (
          <Text key={k} style={styles.strong}>
            {renderInline(t.tokens, k)}
          </Text>
        );
      case "em":
        return (
          <Text key={k} style={styles.em}>
            {renderInline(t.tokens, k)}
          </Text>
        );
      case "codespan":
        return (
          <Text key={k} style={styles.inlineCode}>
            {t.text}
          </Text>
        );
      case "br":
        return "\n";
      case "link":
        return (
          <Text key={k} style={{ color: "#2563eb" }}>
            {renderInline(t.tokens, k)}
          </Text>
        );
      case "text":
        if (t.tokens && t.tokens.length > 0) {
          return <React.Fragment key={k}>{renderInline(t.tokens, k)}</React.Fragment>;
        }
        return t.text ?? "";
      default:
        return t.text ?? "";
    }
  });
}

// ─── Block token renderer ───────────────────────────────────

type AnyToken = Tokens.Generic;

function renderBlock(token: AnyToken, key: string): React.ReactNode {
  switch (token.type) {
    case "heading": {
      const h = token as Tokens.Heading;
      const style =
        h.depth === 1
          ? styles.h1
          : h.depth === 2
            ? styles.h2
            : h.depth === 3
              ? styles.h3
              : styles.h4;
      return (
        <Text key={key} style={style}>
          {renderInline(h.tokens as InlineToken[], key)}
        </Text>
      );
    }
    case "paragraph": {
      const p = token as Tokens.Paragraph;
      return (
        <Text key={key} style={styles.paragraph}>
          {renderInline(p.tokens as InlineToken[], key)}
        </Text>
      );
    }
    case "list": {
      const l = token as Tokens.List;
      return (
        <View key={key} style={{ marginBottom: 8 }}>
          {l.items.map((item, i) => (
            <View key={`${key}-i${i}`} style={styles.listItem}>
              <Text style={styles.bullet}>
                {l.ordered ? `${i + 1}.` : "•"}
              </Text>
              <View style={styles.listContent}>
                {item.tokens.map((t, j) =>
                  renderBlock(t, `${key}-i${i}-t${j}`),
                )}
              </View>
            </View>
          ))}
        </View>
      );
    }
    case "code": {
      const c = token as Tokens.Code;
      return (
        <View key={key} style={styles.code}>
          <Text>{c.text}</Text>
        </View>
      );
    }
    case "blockquote": {
      const b = token as Tokens.Blockquote;
      return (
        <View key={key} style={styles.blockquote}>
          {b.tokens.map((t, i) => renderBlock(t, `${key}-q${i}`))}
        </View>
      );
    }
    case "hr":
      return <View key={key} style={styles.hr} />;
    case "table": {
      const tbl = token as Tokens.Table;
      return (
        <View key={key} style={{ marginVertical: 8 }}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            {tbl.header.map((cell, i) => (
              <Text key={`${key}-h${i}`} style={styles.tableCell}>
                {renderInline(cell.tokens as InlineToken[], `${key}-h${i}`)}
              </Text>
            ))}
          </View>
          {tbl.rows.map((row, ri) => (
            <View key={`${key}-r${ri}`} style={styles.tableRow}>
              {row.map((cell, ci) => (
                <Text key={`${key}-r${ri}c${ci}`} style={styles.tableCell}>
                  {renderInline(cell.tokens as InlineToken[], `${key}-r${ri}c${ci}`)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
    }
    case "space":
      return null;
    case "text": {
      const t = token as Tokens.Text & { tokens?: InlineToken[] };
      return (
        <Text key={key} style={styles.paragraph}>
          {t.tokens ? renderInline(t.tokens, key) : t.text}
        </Text>
      );
    }
    default:
      return null;
  }
}

// ─── Document component ─────────────────────────────────────

interface MarkdownDocumentProps {
  content: string;
}

export function MarkdownDocument({ content }: MarkdownDocumentProps) {
  const tokens = marked.lexer(content);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {tokens.map((token, i) => renderBlock(token, `t${i}`))}
      </Page>
    </Document>
  );
}
