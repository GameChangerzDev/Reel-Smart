import React from "react";
import {
  StatusBar as ExpoStatusBar,
  type StatusBarStyle,
  type StatusBarAnimation,
  type StatusBarProps,
} from "expo-status-bar";
import * as ExpoSB from "expo-status-bar";

export const StatusBar = React.forwardRef<any, StatusBarProps>(
  function StatusBar({ style = "auto", ...props }, _ref) {

    return <ExpoStatusBar style={style} {...props} />;
  }
);

export const setStatusBarStyle = (style: StatusBarStyle, animated?: boolean) =>
  ExpoSB.setStatusBarStyle(style, animated);

export const setStatusBarHidden = (
  hidden: boolean,
  animation?: StatusBarAnimation
) => ExpoSB.setStatusBarHidden(hidden, animation);

// These controls apply to native system bars and have no browser equivalent.
export const setStatusBarBackgroundColor = (_backgroundColor: string, _animated?: boolean) => {};

export const setStatusBarNetworkActivityIndicatorVisible = (_visible: boolean) => {};

export const setStatusBarTranslucent = (_translucent: boolean) => {};

export type { StatusBarStyle, StatusBarAnimation, StatusBarProps };
