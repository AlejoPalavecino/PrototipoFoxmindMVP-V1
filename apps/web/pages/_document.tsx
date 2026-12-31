import Document, { Html, Head, Main, NextScript, type DocumentContext, type DocumentInitialProps } from 'next/document';
import { renderToStaticMarkup } from 'react-dom/server';
import { tokenCaptureScript } from '../src/application/server/token-capture';
import { accessibilityScript } from '../src/application/server/accessibility-script';
import { readNonce } from '../src/application/server/content-security-policy';

/** React hoists resource hints even above ordinary head children. Emit this head atomically. */
class TokenSafeHead extends Head {
  render() {
    const head = super.render();
    const { children, ...attributes } = head.props;
    const nonce = readNonce(this.props.nonce);
    const atributo = nonce ? ` nonce="${nonce}"` : '';
    // Preserve Next's generated metadata/styles/scripts; only the trusted static prefix is added.
    // The accessibility preferences go in their own tag, so neither script depends on the other.
    const markup = `<script${atributo}>${tokenCaptureScript}</script><script${atributo}>${accessibilityScript}</script>${renderToStaticMarkup(<>{children}</>)}`;
    return <head {...attributes} dangerouslySetInnerHTML={{ __html: markup }} />;
  }
}

type Props = DocumentInitialProps & { nonce?: string };

/** proxy.ts sets x-nonce and the matching CSP on every page request. */
export default class FoxMindDocument extends Document<Props> {
  static async getInitialProps(context: DocumentContext): Promise<Props> {
    const initial = await Document.getInitialProps(context);
    return { ...initial, nonce: readNonce(context.req?.headers['x-nonce']) };
  }

  render() {
    const { nonce } = this.props;
    return <Html lang="es">
      <TokenSafeHead nonce={nonce}>
        <meta name="referrer" content="no-referrer" />
        <link rel="icon" type="image/png" sizes="16x16" href="/brand/favicon-cara-16.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-cara-32.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/brand/favicon-48.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/brand/apple-touch-icon-180.png" />
      </TokenSafeHead>
      <body><Main /><NextScript nonce={nonce} /></body>
    </Html>;
  }
}
