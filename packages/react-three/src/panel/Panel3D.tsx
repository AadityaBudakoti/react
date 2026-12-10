import { Container, Text, withOpacity } from "@react-three/uikit";
import type { ReactNode } from "react";

export interface Panel3DAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

export interface Panel3DProps {
  /** Panel title. */
  title: string;
  /** Line under the title. */
  subtitle?: string;
  /** Buttons on the panel. */
  actions?: Panel3DAction[];
  /** Panel width in uikit pixels (1 px = 0.002 world units by default). */
  width?: number;
  /** Dark glass instead of light. */
  dark?: boolean;
  /** Extra uikit content between the text and the buttons. */
  children?: ReactNode;
  /** Accent for the primary button. Hex: WebGL cannot read CSS variables by itself. */
  accent?: string;
}

/**
 * A glass UI panel that lives inside a 3D scene (games, product configurators, XR).
 * Built on pmndrs/uikit for layout, text and pointer events.
 *
 * Accessibility note: content inside WebGL is invisible to screen readers and the
 * keyboard. Mirror every action in normal DOM controls (see the preview for a pattern).
 */
export function Panel3D({ title, subtitle, actions = [], width = 360, dark = false, children, accent = "#0070ee" }: Panel3DProps) {
  const fg = dark ? "#f5f5f7" : "#1d1d1f";
  const fg2 = dark ? "#b4b4bb" : "#55555b"; // solid: uikit text takes hex, not rgba
  return (
    <Container
      width={width}
      flexDirection="column"
      padding={24}
      gap={16}
      borderRadius={28}
      backgroundColor={withOpacity(dark ? "#2a2a2e" : "#ffffff", dark ? 0.55 : 0.6)}
      borderWidth={1}
      borderColor={withOpacity("#ffffff", dark ? 0.18 : 0.7)}
      borderBend={0.4}
      panelMaterialClass="glass"
    >
      <Container flexDirection="column" gap={6}>
        <Text fontSize={22} fontWeight="bold" color={fg} letterSpacing={-0.4}>
          {title}
        </Text>
        {subtitle && (
          <Text fontSize={15} color={fg2} lineHeight="140%">
            {subtitle}
          </Text>
        )}
      </Container>
      {children}
      {actions.length > 0 && (
        <Container flexDirection="row" gap={10} justifyContent="flex-end">
          {actions.map((a) => (
            <Container
              key={a.label}
              height={36}
              paddingX={16}
              borderRadius={18}
              alignItems="center"
              justifyContent="center"
              backgroundColor={a.primary ? accent : withOpacity(dark ? "#ffffff" : "#787880", 0.14)}
              hover={{ backgroundColor: a.primary ? withOpacity(accent, 0.88) : withOpacity(dark ? "#ffffff" : "#787880", 0.24) }}
              active={{ transformScaleX: 0.96, transformScaleY: 0.96 }}
              cursor="pointer"
              onClick={(e) => {
                e.stopPropagation();
                a.onClick();
              }}
            >
              <Text fontSize={15} fontWeight="medium" color={a.primary ? "#ffffff" : fg}>
                {a.label}
              </Text>
            </Container>
          ))}
        </Container>
      )}
    </Container>
  );
}
