import { create } from "zustand"

/** Estado de UI efímero del chat: permite ocultar el dock móvil mientras hay una conversación abierta. */
interface ChatUiState {
  conversationOpen: boolean
  setConversationOpen: (open: boolean) => void
}

export const useChatUiStore = create<ChatUiState>((set) => ({
  conversationOpen: false,
  setConversationOpen: (conversationOpen) => set({ conversationOpen }),
}))
