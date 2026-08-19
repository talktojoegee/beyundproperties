import { ReactNode } from 'react';
import { AiAssistantAddonGate } from '../../../components/ai-assistant';

export default function AiAssistantLayout({ children }: { children: ReactNode }) {
  return <AiAssistantAddonGate>{children}</AiAssistantAddonGate>;
}
