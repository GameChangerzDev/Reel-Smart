package com.reel_smart.fishing.data

import dev.gitlive.firebase.Firebase
import dev.gitlive.firebase.auth.FirebaseAuth
import dev.gitlive.firebase.auth.FirebaseUser
import dev.gitlive.firebase.auth.auth
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class AuthRepository {
    private val auth: FirebaseAuth = Firebase.auth
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    private val _currentUser = MutableStateFlow<FirebaseUser?>(auth.currentUser)
    val currentUser: StateFlow<FirebaseUser?> = _currentUser

    init {
        scope.launch {
            auth.authStateChanged.collect { user ->
                _currentUser.value = user
            }
        }
    }

    suspend fun sendSignInLink(email: String) {
        // Implement using GitLive SDK or platform specific
    }

    suspend fun signOut() {
        auth.signOut()
    }
}
