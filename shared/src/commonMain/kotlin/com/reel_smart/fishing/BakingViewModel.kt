package com.reel_smart.fishing

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class BakingViewModel : ViewModel() {
    private val _uiState: MutableStateFlow<UiState> =
        MutableStateFlow(UiState.Initial)
    val uiState: StateFlow<UiState> =
        _uiState.asStateFlow()

    // AI logic will be injected or platform-specific
    // For now, we'll keep the interface
    
    fun sendPrompt(imageData: ByteArray?, prompt: String) {
        _uiState.value = UiState.Loading
        
        viewModelScope.launch {
            // Placeholder for shared AI logic
            _uiState.value = UiState.Success("Simulated response for: $prompt")
        }
    }
}
