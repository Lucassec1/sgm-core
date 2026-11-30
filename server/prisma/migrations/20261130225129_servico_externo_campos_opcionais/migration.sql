-- AlterTable
ALTER TABLE "Ficha" ALTER COLUMN "numeroEncontro" DROP NOT NULL,
ALTER COLUMN "corCirculo" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ServicoExterno" (
    "id" TEXT NOT NULL,
    "fichaId" TEXT NOT NULL,
    "paroquiaNome" TEXT NOT NULL,
    "numeroEncontro" INTEGER NOT NULL,
    "equipeId" TEXT NOT NULL,
    "coordenou" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServicoExterno_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServicoExterno_fichaId_idx" ON "ServicoExterno"("fichaId");

-- AddForeignKey
ALTER TABLE "ServicoExterno" ADD CONSTRAINT "ServicoExterno_fichaId_fkey" FOREIGN KEY ("fichaId") REFERENCES "Ficha"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicoExterno" ADD CONSTRAINT "ServicoExterno_equipeId_fkey" FOREIGN KEY ("equipeId") REFERENCES "Equipe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
