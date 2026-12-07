-- AlterTable
ALTER TABLE "ObservacaoMontagem" ADD COLUMN     "equipeId" TEXT;

-- CreateIndex
CREATE INDEX "ObservacaoMontagem_equipeId_idx" ON "ObservacaoMontagem"("equipeId");

-- AddForeignKey
ALTER TABLE "ObservacaoMontagem" ADD CONSTRAINT "ObservacaoMontagem_equipeId_fkey" FOREIGN KEY ("equipeId") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
