import type { ReactNode } from 'react';
import newFolderIcon from './icons/folder-plus.svg';
import openFolderIcon from './icons/folder-open.svg';

function ToolbarButton({ label, onClick, children }: { label: string; onClick(): void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="icon-button icon-button-ghost icon-button-sm">
      {children}
    </button>
  );
}

/** The horizontal strip of buttons at the top of the screen. */
export function Toolbar({ onNewWorkspace, onOpenWorkspace }: { onNewWorkspace(): void; onOpenWorkspace(): void }) {
  return (
    <div role="toolbar" className="flex items-center gap-1 border-b border-[var(--border-default)] p-1" data-testid="toolbar">
      <ToolbarButton label="New workspace" onClick={onNewWorkspace}>
        <img src={newFolderIcon} alt="" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton label="Open workspace" onClick={onOpenWorkspace}>
        <img src={openFolderIcon} alt="" className="h-5 w-5" />
      </ToolbarButton>
      <div role="separator" aria-orientation="vertical" className="toolbar-separator" />
    </div>
  );
}
