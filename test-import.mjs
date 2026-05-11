import pkg from "@prisma/client";
console.log("pkg keys:", Object.keys(pkg));
console.log("pkg.PrismaClient:", typeof pkg.PrismaClient);
console.log("pkg.default:", pkg.default);
if (pkg.default) {
  console.log("pkg.default keys:", Object.keys(pkg.default));
  console.log("pkg.default.PrismaClient:", typeof pkg.default.PrismaClient);
}
console.log("typeof pkg:", typeof pkg);
console.log("pkg constructor:", pkg.constructor?.name);
