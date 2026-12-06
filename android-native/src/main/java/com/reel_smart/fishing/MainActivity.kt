package com.reel_smart.fishing

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reel_smart.fishing.ui.auth.AuthScreen
import com.reel_smart.fishing.ui.auth.AuthViewModel
import com.reel_smart.fishing.ui.auth.Factory
import com.reel_smart.fishing.ui.theme.ReelSmartTheme

class MainActivity : ComponentActivity() {
    private var authViewModel: AuthViewModel? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ReelSmartTheme {
                val vm: AuthViewModel = viewModel(factory = AuthViewModel.Factory)
                authViewModel = vm
                val currentUser by vm.currentUser.collectAsState()

                LaunchedEffect(Unit) {
                    vm.handleIntent(intent)
                }

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background,
                ) {
                    if (currentUser == null) {
                        AuthScreen(viewModel = vm) {
                            // onAuthSuccess
                        }
                    } else {
                        BakingScreen(onSignOut = { vm.signOut() })
                    }
                }
            }
        }
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        authViewModel?.handleIntent(intent)
    }
}
