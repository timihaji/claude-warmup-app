import type { CSSProperties, ReactNode } from 'react';

type Props = {
  title: string;
  children: ReactNode;
  color?: string;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
  right?: ReactNode;
  footer?: ReactNode;
};

export function Box({ title, children, color = 'var(--green)', style, bodyStyle, right, footer }: Props) {
  return (
    <div className="box" style={{ borderColor: color, ...style }}>
      <div className="box-head" style={{ borderBottomColor: color, color }}>
        <span className="bracket">┤</span>
        <span className="title">{title}</span>
        <div className="spacer" />
        {right}
        <span className="bracket">├</span>
      </div>
      <div className="box-body" style={bodyStyle}>{children}</div>
      {footer && <div className="box-foot">{footer}</div>}
    </div>
  );
}
