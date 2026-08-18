package com.reel_smart.fishing.ui.auth

import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.CreationExtras
import com.reel_smart.fishing.data.AuthRepository

val AuthViewModel.Companion.Factory: ViewModelProvider.Factory
    get() = object : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : androidx.lifecycle.ViewModel> create(
            modelClass: Class<T>,
            extras: CreationExtras
        ): T {
            // We can just create it here for now
            return AuthViewModel(AuthRepository()) as T
        }
    }
