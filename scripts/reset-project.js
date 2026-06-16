#!/usr/bin/env node
const fs = require("fs"); const path = require("path"); const readline = require("readline");
const root = process.cwd(); const oldDirs = ["app", "components", "hooks", "constants", "scripts"];
const exampleDir = "app-example"; const newAppDir = "app"; const exampleDirPath = path.join(root, exampleDir);
const indexContent = `import { Text, View } from "react-native";
export default function Index() { return (<View style={{flex:1,justifyContent:"center",alignItems:"center"}}><Text>Edit app/index.tsx</Text></View>); }`;
const layoutContent = `import { Stack } from "expo-router";
export default function RootLayout() { return <Stack />; }`;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const moveDirectories = async (userInput) => {
  try {
    if (userInput === "y") { await fs.promises.mkdir(exampleDirPath, { recursive: true }); }
    for (const dir of oldDirs) {
      const oldDirPath = path.join(root, dir);
      if (fs.existsSync(oldDirPath)) {
        if (userInput === "y") { await fs.promises.rename(oldDirPath, path.join(root, exampleDir, dir)); }
        else { await fs.promises.rm(oldDirPath, { recursive: true, force: true }); }
      }
    }
    await fs.promises.mkdir(path.join(root, newAppDir), { recursive: true });
    await fs.promises.writeFile(path.join(root, newAppDir, "index.tsx"), indexContent);
    await fs.promises.writeFile(path.join(root, newAppDir, "_layout.tsx"), layoutContent);
    console.log("Done");
  } catch (error) { console.error(error.message); }
};
rl.question("Move to app-example? (Y/n): ", (a) => { const u = a.trim().toLowerCase() || "y"; if (u === "y" || u === "n") moveDirectories(u).finally(() => rl.close()); });