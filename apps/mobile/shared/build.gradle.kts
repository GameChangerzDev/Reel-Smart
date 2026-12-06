plugins {
    alias(libs.plugins.kotlin.multiplatform)
    id("com.android.kotlin.multiplatform.library")
}

kotlin {
    android {
        namespace = "com.reel_smart.fishing.shared"
        compileSdk = 37
    }
    
    iosX64 {
        binaries.framework {
            baseName = "shared"
            isStatic = true
        }
    }
    iosArm64 {
        binaries.framework {
            baseName = "shared"
            isStatic = true
        }
    }
    iosSimulatorArm64 {
        binaries.framework {
            baseName = "shared"
            isStatic = true
        }
    }

    sourceSets {
        commonMain.dependencies {
            implementation(libs.lifecycle.viewmodel)
            api(libs.firebase.kotlin.auth)
        }
        androidMain.dependencies {
            implementation("com.google.firebase:firebase-auth:23.2.0")
            implementation("com.google.firebase:firebase-common:21.0.0")
        }
    }
}
