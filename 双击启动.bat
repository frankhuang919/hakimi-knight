@echo off
chcp 65001 >nul
title 哈基米骑士 - 启动中
echo 正在为您打开《哈基米骑士》...
start "" "%~dp0index.html"
exit
