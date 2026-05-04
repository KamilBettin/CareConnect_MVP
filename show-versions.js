const fs = require("fs");
const path = require("path");

// Paths
const frontendPath = path.join(__dirname, "frontend", "package.json");
const backendPath = path.join(__dirname, "api", "CareConnect-MVP.csproj");

// Frontend versions
let viteVersion = "Not found";
let reactVersion = "Not found";
let reactDomVersion = "Not found";

if (fs.existsSync(frontendPath)) {
  const pkg = JSON.parse(fs.readFileSync(frontendPath, "utf-8"));
  viteVersion = pkg.devDependencies?.vite || "Not found";
  reactVersion = pkg.dependencies?.react || "Not found";
  reactDomVersion = pkg.dependencies?.["react-dom"] || "Not found";
}

// Backend versions
let aspnetVersion = "Not found";
let efPackages = [];

if (fs.existsSync(backendPath)) {
  const csprojContent = fs.readFileSync(backendPath, "utf-8");

  // TargetFramework
  const matchFramework = csprojContent.match(/<TargetFramework>(.*?)<\/TargetFramework>/);
  if (matchFramework) aspnetVersion = matchFramework[1];

  // All EF Core PackageReferences
  const regex = /<PackageReference\s+Include="(Microsoft\.EntityFrameworkCore[^"]*)"\s+Version="([^"]+)"/g;
  let match;
  while ((match = regex.exec(csprojContent)) !== null) {
    efPackages.push({ name: match[1], version: match[2] });
  }
}

// Node.js version
const nodeVersion = process.version;

// Print results
console.log("=== Project Versions ===");
console.log(`ASP.NET Core TargetFramework: ${aspnetVersion}`);
if (efPackages.length > 0) {
  console.log("Entity Framework Core Packages:");
  efPackages.forEach(pkg => {
    console.log(`- ${pkg.name}: ${pkg.version}`);
  });
} else {
  console.log("Entity Framework Core Packages: Not found");
}
console.log(`Vite: ${viteVersion}`);
console.log(`React: ${reactVersion}`);
console.log(`React DOM: ${reactDomVersion}`);
console.log(`Node.js: ${nodeVersion}`);
