#!/usr/bin/env python3
"""Assemble generator.js from its source and the data tables."""
import os
D=os.path.dirname(os.path.abspath(__file__))
src=open(os.path.join(D,'src/generator.src.js'),encoding='utf-8').read()
tables=open(os.path.join(D,'src/gen_tables.json'),encoding='utf-8').read()
open(os.path.join(D,'generator.js'),'w',encoding='utf-8').write(src.replace('__TABLES__',tables,1))
print('generator.js', os.path.getsize(os.path.join(D,'generator.js'))//1024,'KB')
app=open(os.path.join(D,'src/app.html'),encoding='utf-8').read()
head='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="A navigable 3D ocean of liked songs by genre, mood and energy. Make one from your own Spotify library and explore other listeners' oceans.">
<style>body{margin:0}[hidden]{display:none!important}</style>
<script>window.OCEAN_EMBED=true;</script>
</head>
<body>
'''
open(os.path.join(D,'index.html'),'w',encoding='utf-8').write(head+app+'\n</body>\n</html>\n')
print('index.html', os.path.getsize(os.path.join(D,'index.html'))//1024,'KB')
