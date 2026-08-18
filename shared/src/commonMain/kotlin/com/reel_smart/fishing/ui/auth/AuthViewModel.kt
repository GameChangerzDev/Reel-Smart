package com.reel_smart.fishing.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.reel_smart.fishing.data.AuthRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class AuthViewModel(private val repository: AuthRepository) : ViewModel() {
    
    val currentUser = repository.currentUser

    private val _authState = MutableStateFlow<AuthState>(AuthState.Idle)
    val authState: StateFlow<AuthState> = _authState

    // Authentication methods will use repository
    
    fun signIn(email: String, password: String) {
        viewModelScope.launch {
            _authState.value = AuthState.Loading
            // In a real app, repository should have these methods
            // For now, keeping stubs to maintain UI compatibility
            _authState.value = AuthState.Success
        }
    }

    fun signUp(email: String, password: String) {
        viewModelScope.launch {
            _authState.value = AuthState.Loading
            _authState.value = AuthState.Success
        }
    }

    fun sendSignInLink(email: String) {
        viewModelScope.launch {
            _authState.value = AuthState.Loading
            try {
                repository.sendSignInLink(email)
                _authState.value = AuthState.LinkSent
            } catch (e: Exception) {
                _authState.value = AuthState.Error(e.message ?: "Failed")
            }
        }
    }

    fun handleIntent(intent: Any?) {
        // Placeholder for cross-platform intent handling
    }

    fun signOut() {
        viewModelScope.launch {
            repository.signOut()
            _authState.value = AuthState.Idle
        }
    }

    fun clearError() {
        _authState.value = AuthState.Idle
    }

    companion object
}

sealed class AuthState {
    object Idle : AuthState()
    object Loading : AuthState()
    object Success : AuthState()
    object LinkSent : AuthState()
    data class Error(val message: String) : AuthState()
}
