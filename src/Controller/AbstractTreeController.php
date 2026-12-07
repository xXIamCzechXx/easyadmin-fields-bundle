<?php

declare(strict_types=1);

namespace Iamczech\EasyAdminFieldsBundle\Controller;

use App\Controller\Admin\AbstractCrudController;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\QueryBuilder;
use EasyCorp\Bundle\EasyAdminBundle\Collection\FieldCollection;
use EasyCorp\Bundle\EasyAdminBundle\Collection\FilterCollection;
use EasyCorp\Bundle\EasyAdminBundle\Config\Assets;
use EasyCorp\Bundle\EasyAdminBundle\Dto\EntityDto;
use EasyCorp\Bundle\EasyAdminBundle\Dto\SearchDto;
use Gedmo\Tree\Entity\Repository\NestedTreeRepository;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Throwable;
use SortDirection;

abstract class AbstractTreeController extends AbstractCrudController
{
    abstract public static function getEntityFqcn(): string;

    public function configureAssets(Assets $assets): Assets
    {
        return parent::configureAssets($assets)
            ->addCssFile('@iamczech/easyadmin-fields/styles/tree.css');
    }

    public function createIndexQueryBuilder(SearchDto $searchDto, EntityDto $entityDto, FieldCollection $fields, FilterCollection $filters): QueryBuilder
    {
        return parent::createIndexQueryBuilder($searchDto, $entityDto, $fields, $filters)
            ->leftJoin(static::getEntityFqcn(), 'treeRoot', 'WITH', 'treeRoot.id = entity.root')
            ->orderBy('treeRoot.sequence', SortDirection::Ascending)
            ->addOrderBy('treeRoot.id', SortDirection::Ascending)
            ->addOrderBy('entity.left', SortDirection::Ascending);
    }

    #[Route('/_easyadmin-fields-bundle/tree/reorder', name: 'iamczech_easyadminfields_tree_reorder', methods: ['POST'])]
    public function reorder(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);
        $entityManager = $this->container->get('doctrine')->getManagerForClass($data['class']);

        /** @var NestedTreeRepository $repo */
        $repo = $entityManager->getRepository($data['class']);
        if (!$repo instanceof NestedTreeRepository) {
            return new JsonResponse(['success' => false, 'error' => 'Entity is not a Gedmo Tree'], 400);
        }
        if (!$data || empty($data['id']) || !array_key_exists('parent', $data) || !array_key_exists('prev', $data) || !array_key_exists('next', $data)) {
            return new JsonResponse(['success' => false, 'error' => 'Invalid payload –> id, parent, prev or next is missing in request'], 400);
        }
        if (!$node = $repo->find((int)$data['id'])) {
            return new JsonResponse(['success' => false, 'error' => 'Node not found'], 404);
        }

        try {
            $targetParent = null;
            if ($data['toRoot']) {
                $node->setParent(null);
                $entityManager->persist($node);
            } else {
                if ($previous = $repo->find($data['prev'] ?? 0)) {
                    $targetParent = $previous->getParent();
                    $repo->persistAsNextSiblingOf($node, $previous);
                } elseif ($next = $repo->find($data['next'] ?? 0)) {
                    $targetParent = $next->getParent();
                    $repo->persistAsPrevSiblingOf($node, $next);
                } elseif ($parent = $repo->find($data['parent'] ?? 0)) {
                    $targetParent = $parent;
                    $repo->persistAsFirstChildOf($node, $parent);
                } else {
                    return new JsonResponse(['success' => false, 'error' => 'Unable to determine position, check ajax payload']);
                }
            }

            if ($data['toRoot'] || $data['fromRoot']) {
                $roots = $repo->findBy(['parent' => null], ['sequence' => 'ASC', 'id' => 'ASC']);
                $filtered = array_filter($roots, fn($r) => $r->getId() !== $node->getId());
                $ordered = array_values($filtered);

                array_splice($ordered, (int)($data['newIndex'] ?? count($ordered)), 0, [$node]);

                $sequence = 1;
                foreach ($ordered as $root) {
                    $root->setSequence($sequence++);
                    $entityManager->persist($root);
                }
            }
            $this->afterTreeNodeMoved($node, $targetParent, $entityManager);
            $entityManager->flush();

            return new JsonResponse(['success' => true]);
        } catch (Throwable $e) {
            return new JsonResponse(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    protected function afterTreeNodeMoved(object $node, ?object $targetParent, EntityManagerInterface $entityManager): void
    {
    }
}
