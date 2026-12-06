package com.reel_smart.fishing.data

import dev.gitlive.firebase.Firebase
import dev.gitlive.firebase.auth.ActionCodeSettings
import dev.gitlive.firebase.auth.AndroidPackageName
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
        auth.sendSignInLinkToEmail(
            email = email,
            actionCodeSettings = ActionCodeSettings(
                url = "https://reelsmart.web.app/auth/finish",
                canHandleCodeInApp = true,
                androidPackageName = AndroidPackageName(
                    packageName = "com.createinc.a0d94811d4bed4c27812aa3eee4f367d1",
                    installIfNotAvailable = true,
                    minimumVersion = "24"
                ),
                iOSBundleId = "com.reel-smart.reel-smartai"
            )
        )
    }

    suspend fun signOut() {
        auth.signOut()
    }
}
